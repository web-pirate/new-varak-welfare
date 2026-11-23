import { isOwnerOrAdmin } from "@/lib/file-access";
import { prisma } from "@/lib/prisma";
import { slugId } from "@/lib/slug";
import type { CampaignFilters, PaginatedResponse, CampaignWithRelations } from "@/types";

export async function getFeaturedCampaigns(limit = 6) {
  return prisma.campaign.findMany({
    where: {
      status: "APPROVED",
      isFeatured: true,
    },
    include: {
      cancerType: true,
      createdBy: {
        select: { id: true, firstName: true, lastName: true, avatarUrl: true },
      },
      state: true,
      district: true,
      _count: {
        select: { donations: true, comments: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getCampaigns(
  filters: CampaignFilters = {}
): Promise<PaginatedResponse<CampaignWithRelations>> {
  const {
    search: rawSearch,
    cancerType,
    state,
    status = "APPROVED",
    sortBy = "recent",
    page: rawPage = 1,
    pageSize = 12,
  } = filters;
  // Bound what the public URL can ask for: a junk page (NaN) would crash the query, a huge one scans the table
  const search = rawSearch?.slice(0, 100);
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(Math.trunc(rawPage), 1), 500) : 1;

  const where: Record<string, unknown> = { status };

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { beneficiaryName: { contains: search, mode: "insensitive" } },
    ];
  }

  if (cancerType) {
    where.cancerType = { slug: cancerType };
  }

  if (state) {
    where.state = { code: state };
  }

  const orderBy: Record<string, string> =
    sortBy === "most_funded"
      ? { amountRaised: "desc" }
      : sortBy === "most_donors"
        ? { donorCount: "desc" }
        : { createdAt: "desc" };

  const [data, total] = await Promise.all([
    prisma.campaign.findMany({
      where,
      include: {
        cancerType: true,
        createdBy: {
          select: { id: true, firstName: true, lastName: true, avatarUrl: true },
        },
        state: true,
        district: true,
        _count: {
          select: { donations: true, comments: true },
        },
      },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.campaign.count({ where }),
  ]);

  return {
    data: data as CampaignWithRelations[],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

// Exact slug first. If the readable part is stale or mistyped, the id at the end still finds the campaign.
export async function getCampaignBySlug(slug: string) {
  const campaign = await findCampaign(slug);
  if (!campaign || campaign.status === "APPROVED" || campaign.status === "COMPLETED") return campaign;
  // Pending, rejected or suspended: only the owner and staff may see it
  return (await isOwnerOrAdmin(campaign.createdBy.clerkId)) ? campaign : null;
}

async function findCampaign(slug: string) {
  const exact = await loadCampaign(slug);
  if (exact) return exact;
  const id = slugId(slug);
  if (!id) return null;
  const match = await prisma.campaign.findFirst({ where: { slug: { endsWith: `-${id}` } }, select: { slug: true } });
  return match ? loadCampaign(match.slug) : null;
}

async function loadCampaign(slug: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { slug },
    include: {
      cancerType: true,
      createdBy: {
        select: {
          id: true,
          clerkId: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          email: true,
        },
      },
      state: true,
      district: true,
      images: { orderBy: { position: "asc" } },
      documents: true,
      updates: { orderBy: { createdAt: "desc" } },
      comments: {
        include: {
          author: {
            select: { id: true, firstName: true, lastName: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      donations: {
        where: { status: "COMPLETED" },
        select: {
          id: true,
          amount: true,
          donorName: true,
          isAnonymous: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (campaign) {
    // Anonymous donors: never let the name leave the server
    campaign.donations = campaign.donations.map((d) => (d.isAnonymous ? { ...d, donorName: null } : d));
    await prisma.campaign.update({
      where: { slug },
      data: { viewCount: { increment: 1 } },
    });
  }

  return campaign;
}

export async function getCancerTypes() {
  return prisma.cancerType.findMany({
    orderBy: { name: "asc" },
  });
}

export async function getStates() {
  return prisma.state.findMany({
    orderBy: { name: "asc" },
  });
}

export async function getDistricts(stateId: string) {
  return prisma.district.findMany({
    where: { stateId },
    orderBy: { name: "asc" },
  });
}

export async function getRecentDonations(limit = 10) {
  try {
    const rows = await prisma.donation.findMany({
      where: { status: "COMPLETED" },
      select: {
        id: true,
        amount: true,
        donorName: true,
        donorCity: true,
        isAnonymous: true,
        createdAt: true,
        campaign: {
          select: { title: true, slug: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    // Anonymous donors: no name or city in the page data
    return rows.map((d) => (d.isAnonymous ? { ...d, donorName: null, donorCity: null } : d));
  } catch {
    return [];
  }
}

export async function getPlatformStats() {
  try {
    const [campaignStats, donorStats] = await Promise.all([
      prisma.campaign.aggregate({
        where: { status: "APPROVED" },
        _sum: { amountRaised: true },
        _count: true,
      }),
      prisma.donation.aggregate({
        where: { status: "COMPLETED" },
        _count: true,
      }),
    ]);
    return {
      totalRaised: Number(campaignStats._sum.amountRaised ?? 0),
      totalCampaigns: campaignStats._count,
      totalDonors: donorStats._count,
    };
  } catch {
    return { totalRaised: 0, totalCampaigns: 0, totalDonors: 0 };
  }
}
