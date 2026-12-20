import yearRecap2026260Img from '@assets/img/ihaq/YearRecap2026_260.jpg';
import { BannerCreative, BannerSize } from '@domains/promotions/model/types';

export const BANNER_CREATIVE_YEAR_RECAP_2026_260: BannerCreative = {
  id: 'YearRecap2026_260',
  size: '260x400',
  imageSrc: yearRecap2026260Img,
  altKey: 'promotions.banners.yearRecap2026',
  campaign: 'year_recap_2026',
  contentId: 'year_recap_2026_260',
  partner: 'ihaq',
};

export const BANNER_CREATIVES: BannerCreative[] = [BANNER_CREATIVE_YEAR_RECAP_2026_260];

export const BANNER_CREATIVES_BY_SIZE: Record<BannerSize, BannerCreative[]> = {
  '800x110': [],
  '500x80': [],
  '320x165': [],
  '260x400': [BANNER_CREATIVE_YEAR_RECAP_2026_260],
};

export const BANNER_CREATIVES_BY_ID: Record<string, BannerCreative> = {
  [BANNER_CREATIVE_YEAR_RECAP_2026_260.id]: BANNER_CREATIVE_YEAR_RECAP_2026_260,
};
