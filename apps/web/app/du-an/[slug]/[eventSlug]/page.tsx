import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import EventMapDynamic from "@/components/events/EventMapDynamic";
import { fetchProjectBySlug } from "@dxmd/wp-client/projects";
import { buildEventJsonLd, safeJsonLd } from "@dxmd/seo";
import { HCM_FALLBACK_COORDS, parseCoords, slugify } from "@dxmd/shared/utils";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; eventSlug: string }>;
}): Promise<Metadata> {
  const { slug, eventSlug } = await params;

  try {
    const project = await fetchProjectBySlug(slug);
    if (!project) return { title: "Sự kiện không tồn tại" };

    const eventsData = project.events || project.acf?.events || [];
    const event = eventsData.find((e) => slugify(e.name_event || "") === eventSlug);
    if (!event) return { title: "Sự kiện không tồn tại" };

    const coords =
      parseCoords(event.location_events) ??
      parseCoords(project.acf?.["vị_tri"]) ??
      HCM_FALLBACK_COORDS;

    const eventTitle = event.name_event || "Sự kiện";
    const projectNameText = project.title || "Dự án";
    const imageUrl = event.banner_event?.url || project.acf?.banner_img || "";
    const descriptionText =
      event.description_event ||
      `Xem bản đồ chỉ đường và thông tin chi tiết sự kiện ${eventTitle} thuộc dự án ${projectNameText} tại ${project.location}.`;

    return {
      title: `${eventTitle} - ${projectNameText}`,
      description: descriptionText,
      alternates: {
        canonical: `/du-an/${slug}/${eventSlug}`,
      },
      other: {
        "geo.region": "VN",
        "geo.placename": `${project.location}, ${project.region}`,
        "geo.position": `${coords.lat};${coords.lng}`,
        ICBM: `${coords.lat}, ${coords.lng}`,
      },
      openGraph: {
        title: `${eventTitle} - ${projectNameText}`,
        description: descriptionText,
        url: `/du-an/${slug}/${eventSlug}`,
        siteName: "DXMD RealMap",
        locale: "vi_VN",
        images: imageUrl
          ? [
              {
                url: imageUrl,
                width: 1200,
                height: 630,
                alt: `Hình ảnh sự kiện ${eventTitle}`,
              },
            ]
          : [],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: `${eventTitle} - ${projectNameText}`,
        description: descriptionText,
        images: imageUrl ? [imageUrl] : [],
      },
    };
  } catch {
    return {
      title: "Bản Đồ Sự Kiện",
      description:
        "Xem bản đồ chỉ đường và thông tin chi tiết sự kiện bất động sản trên DXMD RealMap.",
    };
  }
}

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string; eventSlug: string }>;
}) {
  const { slug, eventSlug } = await params;

  const project = await fetchProjectBySlug(slug);
  if (!project) notFound();

  const eventsData = project.events || project.acf?.events || [];
  const event = eventsData.find((e) => slugify(e.name_event || "") === eventSlug);
  if (!event) notFound();

  const coords =
    parseCoords(event.location_events) ??
    parseCoords(project.acf?.["vị_tri"]) ??
    HCM_FALLBACK_COORDS;

  const cleanEvent = { ...event, slug: eventSlug };
  const jsonLd = buildEventJsonLd(project, cleanEvent, coords);

  return (
    <div className="h-dvh w-screen bg-gray-50 overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <article className="sr-only" aria-label={`Sự kiện ${cleanEvent.name_event || project.title}`}>
        <nav aria-label="Breadcrumb">
          <Link href="/">Bản đồ dự án</Link> /{" "}
          <Link href={`/du-an/${project.slug}`}>{project.title}</Link> /{" "}
          <span>{cleanEvent.name_event || "Sự kiện"}</span>
        </nav>
        <h1>
          {cleanEvent.name_event || "Sự kiện"} — Dự án {project.title}
        </h1>
        {cleanEvent.time_event && <p>Thời gian: {cleanEvent.time_event}</p>}
        <p>
          Địa điểm: {project.location} ({project.region}) — Tọa độ GPS: {coords.lat}, {coords.lng}
        </p>
        {cleanEvent.description_event && <p>{cleanEvent.description_event}</p>}
      </article>

      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center bg-gray-100">
            <div className="w-8 h-8 rounded-full border-4 border-rose-600 border-t-transparent animate-spin" />
          </div>
        }
      >
        <EventMapDynamic
          project={project}
          event={cleanEvent}
          lat={coords.lat}
          lng={coords.lng}
        />
      </Suspense>
    </div>
  );
}
