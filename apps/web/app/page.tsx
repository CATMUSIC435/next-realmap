import type { Metadata } from "next";
import Link from "next/link";
import MapBoxDynamic from "@/components/MapBoxDynamic";
import { fetchProjectList } from "@dxmd/wp-client/projects";
import { buildHomeJsonLd, safeJsonLd } from "@dxmd/seo";
import type { ProjectListItem } from "@dxmd/shared/types/project";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  other: {
    "geo.region": "VN-SG",
    "geo.placename": "TP. Thủ Đức, TP. Hồ Chí Minh",
    "geo.position": "10.8384;106.7155",
    ICBM: "10.8384, 106.7155",
  },
};

export default async function Home() {
  const position = { lat: 10.82893655810392, lng: 106.71405486301626 };

  let initialProjects: ProjectListItem[] = [];
  try {
    initialProjects = await fetchProjectList();
  } catch (err) {
    console.error("SSR fetchProjectList failed, falling back to client fetch:", err);
  }

  const jsonLd = buildHomeJsonLd(initialProjects);

  return (
    <div className="flex h-dvh w-screen overflow-hidden font-sans bg-white dark:bg-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <main className="relative h-full w-full">
        {/* SSR-rendered semantic directory for Googlebot, Local SEO & AI Search crawlers */}
        <section className="sr-only" aria-label="Danh sách dự án bất động sản DXMD RealMap">
          <h1>Bản Đồ Bất Động Sản Tương Tác 3D DXMD Vietnam</h1>
          <p>
            Khám phá {initialProjects.length} dự án căn hộ, nhà phố, khu đô thị tại TP.HCM, Bình
            Dương, Đồng Nai và vùng phụ cận kèm tọa độ GPS, nhà mẫu, Virtual Tour 360°, mặt bằng và
            chỉ đường trực tiếp.
          </p>
          <nav aria-label="Điều hướng nền tảng DXMD">
            <ul>
              <li><Link href="/tin-tuc">Tin tức thị trường &amp; dự án bất động sản DXMD Vietnam</Link></li>
              <li><Link href="/avatar">Tạo Avatar chiến dịch DXMD Vietnam</Link></li>
              <li><Link href="/invitations">Tạo Thư mời sự kiện DXMD Vietnam</Link></li>
            </ul>
          </nav>
          <nav aria-label="Danh mục dự án">
            <ul>
              {initialProjects.map((project) => (
                <li key={project.id}>
                  <Link href={`/du-an/${project.slug}`}>
                    {project.title} — {project.location} ({project.region})
                  </Link>
                  {project.summaryText ? <p>{project.summaryText}</p> : null}
                </li>
              ))}
            </ul>
          </nav>
        </section>

        <MapBoxDynamic
          lat={position.lat}
          lng={position.lng}
          initialProjects={initialProjects}
        />
      </main>
    </div>
  );
}
