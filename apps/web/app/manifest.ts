import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DXMD RealMap — Bản Đồ Bất Động Sản 3D",
    short_name: "DXMD RealMap",
    description:
      "Bản đồ bất động sản tương tác 3D tại TP.HCM, Bình Dương, Đồng Nai. Tra cứu vị trí dự án, nhà mẫu, tour 360°, tiện ích xung quanh và chỉ đường nhanh.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    lang: "vi",
    icons: [
      {
        src: "https://dxmdvietnam.vn/files/2022/07/favicon-dxmd-vietnam.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}
