export interface Coords {
  lat: number;
  lng: number;
}

export interface ProjectOverviewItem {
  img?: string;
  title?: string;
  desc?: string;
}

export interface ProjectUtilityItem {
  img?: string;
  title?: string;
  sub_title?: string;
}

export interface ProjectProductItem {
  img?: string;
  title?: string;
}

export interface ProjectGalleryItem {
  img?: string;
  title?: string;
}

export interface ProjectTvVideoItem {
  img?: string;
  title?: string;
  id_youtube?: string;
  url?: string;
  link?: string;
}

export interface ProjectEvent {
  name_event?: string;
  time_event?: string;
  description_event?: string;
  location_events?: string;
  banner_event?: {
    url?: string;
  };
  slug?: string;
}

export interface ProjectAcf {
  ["vị_tri"]?: string;
  ["vị_tri_nha_mẫu"]?: string;
  banner_img?: string;
  logo?: string;
  logo_white?: string;
  hinh_anh_du_an?: string;
  link_page?: string;
  gt_slogan?: string;
  gt_phone?: string;
  gt_web?: string;
  gt_location?: string;
  gt_desc?: string;
  tq_title?: string;
  tq_title_sub?: string;
  tq_content?: string;
  tq_over_content?: string;
  tq_list?: ProjectOverviewItem[];
  vt_title?: string;
  vt_title_sub?: string;
  vt_img?: string;
  vt_content?: string;
  ti_title?: string;
  ti_title_sub?: string;
  ti_desc?: string;
  ti_list?: ProjectUtilityItem[];
  mb_title?: string;
  mb_title_sub?: string;
  mb_content?: string;
  mb_img?: string;
  sp_title?: string;
  sp_title_sub?: string;
  sp_desc?: string;
  sp_list?: ProjectProductItem[];
  tv_imgs?: ProjectGalleryItem[];
  tv_video?: ProjectTvVideoItem[] | string;
  tv_360?: string;
  lh_content?: string;
  lh_banner?: string;
  video_youtube?: string | Array<string | { url?: string; link?: string }>;
  video_tiktok?: string | Array<string | { url?: string; link?: string }>;
  tin_tuc?: string | string[];
  facebook_post?: string | string[];
  events?: ProjectEvent[];
  [key: string]: unknown;
}

/**
 * Slim DTO serialized for the Home Map, Smart Search, Compare & AI/SEO Index.
 */
export interface ProjectListItem {
  id: number;
  slug: string;
  title: string;
  image: string;
  bannerImg?: string;
  logoWhite?: string;
  lat: number;
  lng: number;
  location: string;
  region: string;
  developer?: string;
  bank?: string;
  phone?: string;
  website?: string;
  slogan?: string;
  has360: boolean;
  hasModelHouse: boolean;
  hasVideo: boolean;
  tqTitle?: string;
  tqTitleSub?: string;
  gtDesc?: string;
  summaryText?: string;
  excerptHtml?: string;
  tqList?: ProjectOverviewItem[];
}

/**
 * Full serializable project object passed to Single Project & Event pages.
 */
export interface ProjectDetail {
  id: number;
  slug: string;
  title: string;
  modified?: string;
  location: string;
  region: string;
  developer?: string;
  phone?: string;
  website?: string;
  slogan?: string;
  tour360Url?: string;
  summaryText?: string;
  excerptHtml?: string;
  contentHtml?: string;
  acf: ProjectAcf;
  events?: ProjectEvent[];
}
