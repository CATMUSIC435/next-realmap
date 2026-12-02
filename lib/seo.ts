import { DEFAULT_HOTLINE, SITE_URL, parseCoords } from "@/lib/utils";
import type { Coords, ProjectDetail, ProjectEvent, ProjectListItem } from "@/types/project";

/**
 * Safely serializes JSON-LD for `<script type="application/ld+json">`, escaping `<`
 * so CMS content can never break out of the script tag (`</script>` XSS vector).
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface ProjectFaq {
  question: string;
  answer: string;
}

export function buildProjectFaqs(project: ProjectDetail, coords: Coords): ProjectFaq[] {
  const name = project.title;
  const faqs: ProjectFaq[] = [
    {
      question: `Vị trí dự án ${name} ở đâu?`,
      answer: `${name} tọa lạc tại ${project.location} (khu vực ${project.region}), tọa độ GPS ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}. Bạn có thể xem bản đồ tương tác 3D và nhận chỉ đường trực tiếp tại DXMD RealMap.`,
    },
    {
      question: `Chủ đầu tư và thông tin nổi bật của ${name} là gì?`,
      answer: project.developer
        ? `${name} được phát triển bởi ${project.developer}. ${project.summaryText || `Xem đầy đủ mặt bằng, tiện ích và thiết kế căn hộ trên bản đồ ${name}.`}`
        : project.summaryText ||
          `Thông tin chi tiết về quy mô, mặt bằng, tiện ích nội khu và pháp lý của dự án ${name} được cập nhật đầy đủ trên DXMD RealMap.`,
    },
    {
      question: `Làm sao để chỉ đường đến dự án hoặc nhà mẫu ${name}?`,
      answer: project.acf?.["vị_tri_nha_mẫu"]
        ? `Dự án ${name} có ghim riêng vị trí dự án và vị trí Nhà mẫu / Sales Gallery trên bản đồ. Bạn có thể chọn chỉ đường từ vị trí GPS hiện tại, đo thời gian từ Sân bay Tân Sơn Nhất / Quận 1, hoặc mở nhanh Google Maps và đặt xe Grab.`
        : `Bạn có thể bấm nút Chỉ đường trên bản đồ ${name} để dẫn đường từ vị trí GPS hiện tại, nhập điểm xuất phát tùy chọn hoặc mở trực tiếp bằng Google Maps / Grab.`,
    },
    {
      question: `Hotline tư vấn và trải nghiệm thực tế ảo 360° dự án ${name}?`,
      answer: `${project.tour360Url ? `Dự án ${name} hỗ trợ tham quan thực tế ảo Virtual Tour 360° trực tuyến ngay trên bản đồ. ` : ""}Liên hệ hotline tư vấn chính thức ${project.phone || DEFAULT_HOTLINE} hoặc mở Zalo Mini App DXMD để nhận bảng giá và lịch hẹn tham quan.`,
    },
  ];

  return faqs;
}

export function buildHomeJsonLd(projects: ProjectListItem[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateAgent",
        "@id": `${SITE_URL}/#organization`,
        name: "DXMD Vietnam — Bản Đồ Bất Động Sản RealMap",
        url: SITE_URL,
        logo: "https://dxmdvietnam.vn/files/2022/07/favicon-dxmd-vietnam.png",
        telephone: DEFAULT_HOTLINE,
        address: {
          "@type": "PostalAddress",
          streetAddress: "105 Quốc lộ 13, Phường Hiệp Bình",
          addressLocality: "TP. Thủ Đức",
          addressRegion: "TP. Hồ Chí Minh",
          addressCountry: "VN",
        },
        areaServed: [
          { "@type": "City", name: "Thành phố Hồ Chí Minh" },
          { "@type": "AdministrativeArea", name: "Bình Dương" },
          { "@type": "AdministrativeArea", name: "Đồng Nai" },
          { "@type": "AdministrativeArea", name: "Long An" },
          { "@type": "AdministrativeArea", name: "Bà Rịa - Vũng Tàu" },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "DXMD RealMap — Bản Đồ Dự Án Bất Động Sản Tương Tác 3D",
        inLanguage: "vi-VN",
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#project-list`,
        name: "Danh sách dự án bất động sản trên bản đồ DXMD RealMap",
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${SITE_URL}/du-an/${project.slug}`,
          name: project.title,
          item: {
            "@type": "Residence",
            name: project.title,
            url: `${SITE_URL}/du-an/${project.slug}`,
            image: project.bannerImg || project.image,
            description: project.summaryText || `${project.title} tại ${project.location}`,
            address: {
              "@type": "PostalAddress",
              streetAddress: project.location,
              addressRegion: project.region,
              addressCountry: "VN",
            },
            geo: {
              "@type": "GeoCoordinates",
              latitude: project.lat,
              longitude: project.lng,
            },
          },
        })),
      },
    ],
  };
}

export function buildProjectJsonLd(project: ProjectDetail, coords: Coords) {
  const pageUrl = `${SITE_URL}/du-an/${project.slug}`;
  const banner = project.acf?.banner_img || project.acf?.logo;
  const faqs = buildProjectFaqs(project, coords);
  const modelCoords = parseCoords(project.acf?.["vị_tri_nha_mẫu"]);

  const additionalProperty = (project.acf?.tq_list || [])
    .filter((item) => item?.title && item?.desc)
    .map((item) => ({
      "@type": "PropertyValue",
      name: item.title,
      value: item.desc,
    }));

  const videoObjects: Array<Record<string, unknown>> = [];
  if (Array.isArray(project.acf?.tv_video)) {
    for (const v of project.acf.tv_video) {
      if (v?.id_youtube) {
        videoObjects.push({
          "@type": "VideoObject",
          name: v.title || `Video giới thiệu dự án ${project.title}`,
          description: `Video review thực tế dự án ${project.title} tại ${project.location}.`,
          thumbnailUrl: v.img || `https://i.ytimg.com/vi/${v.id_youtube}/hqdefault.jpg`,
          embedUrl: `https://www.youtube.com/embed/${v.id_youtube}`,
          contentUrl: `https://www.youtube.com/watch?v=${v.id_youtube}`,
          uploadDate: project.modified || new Date().toISOString(),
        });
      }
    }
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Bản đồ dự án",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: project.region,
            item: `${SITE_URL}/?q=${encodeURIComponent(project.region)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": ["RealEstateListing", "Place"],
        "@id": `${pageUrl}#listing`,
        name: project.title,
        alternateName: project.acf?.tq_title || undefined,
        description:
          project.summaryText ||
          `Bản đồ vị trí 3D, chỉ đường, thông tin nhà mẫu và mặt bằng dự án ${project.title} tại ${project.location}.`,
        url: pageUrl,
        image: banner ? [banner] : undefined,
        telephone: project.phone || DEFAULT_HOTLINE,
        dateModified: project.modified,
        hasMap: `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: project.location,
          addressRegion: project.region,
          addressCountry: "VN",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: coords.lat,
          longitude: coords.lng,
        },
        additionalProperty: additionalProperty.length > 0 ? additionalProperty : undefined,
        containsPlace: modelCoords
          ? {
              "@type": "Place",
              name: `Nhà mẫu / Sales Gallery ${project.title}`,
              geo: {
                "@type": "GeoCoordinates",
                latitude: modelCoords.lat,
                longitude: modelCoords.lng,
              },
            }
          : undefined,
        subjectOf: project.tour360Url
          ? {
              "@type": "WebPage",
              name: `Tham quan thực tế ảo 360° dự án ${project.title}`,
              url: project.tour360Url,
            }
          : undefined,
        broker: {
          "@type": "RealEstateAgent",
          name: "DXMD Vietnam",
          url: SITE_URL,
          telephone: project.phone || DEFAULT_HOTLINE,
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
      ...videoObjects,
    ],
  };
}

export function buildEventJsonLd(
  project: ProjectDetail,
  event: ProjectEvent & { slug: string },
  coords: Coords
) {
  const projectUrl = `${SITE_URL}/du-an/${project.slug}`;
  const eventUrl = `${projectUrl}/${event.slug}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Bản đồ dự án", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: project.title, item: projectUrl },
          {
            "@type": "ListItem",
            position: 3,
            name: event.name_event || "Sự kiện",
            item: eventUrl,
          },
        ],
      },
      {
        "@type": "Event",
        name: event.name_event || `Sự kiện ${project.title}`,
        description:
          event.description_event ||
          `Sự kiện thuộc dự án ${project.title} tại ${project.location}.`,
        url: eventUrl,
        image: event.banner_event?.url || project.acf?.banner_img || undefined,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        location: {
          "@type": "Place",
          name: `${event.name_event || "Địa điểm sự kiện"} - ${project.title}`,
          address: {
            "@type": "PostalAddress",
            streetAddress: project.location,
            addressRegion: project.region,
            addressCountry: "VN",
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: coords.lat,
            longitude: coords.lng,
          },
        },
        organizer: {
          "@type": "Organization",
          name: "DXMD Vietnam",
          url: SITE_URL,
        },
      },
    ],
  };
}
