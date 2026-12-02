import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SingleMapDynamic from "@/components/SingleMapDynamic";
import { fetchProjectBySlug, fetchProjectList } from "@/lib/projects";
import { buildProjectFaqs, buildProjectJsonLd, safeJsonLd } from "@/lib/seo";
import { HCM_FALLBACK_COORDS, parseCoords } from "@/lib/utils";

export const revalidate = 120;

export async function generateStaticParams() {
  try {
    const projects = await fetchProjectList();
    return projects.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const project = await fetchProjectBySlug(slug);
    if (!project) return { title: "Dự án không tồn tại" };

    const coords = parseCoords(project.acf?.["vị_tri"]) ?? HCM_FALLBACK_COORDS;
    const titleText = project.title || "Dự án";
    const imageUrl =
      project.acf?.banner_img || project.acf?.logo || project.acf?.hinh_anh_du_an || "";
    const descriptionText =
      project.summaryText ||
      `Xem bản đồ vị trí 3D, chỉ đường GPS, nhà mẫu, tiện ích xung quanh và thông tin chi tiết dự án ${titleText} tại ${project.location}.`;

    return {
      title: `Vị trí dự án ${titleText} (${project.region})`,
      description: descriptionText,
      keywords: [
        titleText,
        `vị trí ${titleText}`,
        `bản đồ ${titleText}`,
        `nhà mẫu ${titleText}`,
        `dự án ${project.region}`,
        project.developer ? `chủ đầu tư ${project.developer}` : "bất động sản DXMD",
        "DXMD Vietnam",
      ],
      alternates: {
        canonical: `/du-an/${slug}`,
      },
      other: {
        "geo.region": "VN",
        "geo.placename": `${project.location}, ${project.region}`,
        "geo.position": `${coords.lat};${coords.lng}`,
        ICBM: `${coords.lat}, ${coords.lng}`,
      },
      openGraph: {
        title: `Vị trí bản đồ 3D & thông tin dự án ${titleText} — ${project.region}`,
        description: descriptionText,
        url: `/du-an/${slug}`,
        siteName: "DXMD RealMap",
        locale: "vi_VN",
        images: imageUrl
          ? [
              {
                url: imageUrl,
                width: 1200,
                height: 630,
                alt: `Bản đồ vị trí dự án ${titleText}`,
              },
            ]
          : [],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: `Vị trí dự án ${titleText} (${project.region})`,
        description: descriptionText,
        images: imageUrl ? [imageUrl] : [],
      },
    };
  } catch {
    return {
      title: "Bản Đồ Dự Án",
      description:
        "Xem bản đồ vị trí 3D, chỉ đường GPS, tiện ích xung quanh và thông tin chi tiết dự án bất động sản trên DXMD RealMap.",
    };
  }
}

export default async function ProjectSingleMapPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const project = await fetchProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const coords = parseCoords(project.acf?.["vị_tri"]) ?? HCM_FALLBACK_COORDS;
  const jsonLd = buildProjectJsonLd(project, coords);
  const faqs = buildProjectFaqs(project, coords);

  return (
    <div className="h-dvh w-screen bg-gray-50 overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      {/* SSR semantic content for Search Engines, Local SEO & AI Answer Engines */}
      <article className="sr-only" aria-label={`Thông tin chi tiết dự án ${project.title}`}>
        <nav aria-label="Breadcrumb">
          <Link href="/">Bản đồ dự án DXMD</Link> / <span>{project.region}</span> /{" "}
          <span>{project.title}</span>
        </nav>
        <h1>
          Vị trí &amp; Bản đồ dự án {project.title} — {project.location}
        </h1>
        {project.slogan && <p>{project.slogan}</p>}
        <p>
          Địa chỉ: {project.location} ({project.region}). Tọa độ GPS: {coords.lat}, {coords.lng}.
          {project.phone ? ` Hotline tư vấn: ${project.phone}.` : ""}
        </p>
        {project.summaryText && <p>{project.summaryText}</p>}
        {project.acf?.tq_list && project.acf.tq_list.length > 0 && (
          <dl>
            {project.acf.tq_list.map((spec, idx) => (
              <div key={idx}>
                <dt>{spec.title}</dt>
                <dd>{spec.desc}</dd>
              </div>
            ))}
          </dl>
        )}
        <section>
          <h2>Câu hỏi thường gặp về dự án {project.title}</h2>
          {faqs.map((faq, idx) => (
            <div key={idx}>
              <h3>{faq.question}</h3>
              <p>{faq.answer}</p>
            </div>
          ))}
        </section>
      </article>

      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center bg-gray-100">
            <div className="w-8 h-8 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          </div>
        }
      >
        <SingleMapDynamic project={project} lat={coords.lat} lng={coords.lng} />
      </Suspense>
    </div>
  );
}
