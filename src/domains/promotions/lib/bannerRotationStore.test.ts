import { beforeEach, describe, expect, it } from 'vitest';

import { BannerCreative } from '@domains/promotions/model/types';

import {
  getNextVerticalBannerCreative,
  getStoredRotationIndex,
  resetVerticalBannerRotation,
  saveRotationIndex,
  VERTICAL_BANNER_IDS,
  VERTICAL_ROTATION_INDEX_KEY,
} from './bannerRotationStore';

const makeCreative = (id: string): BannerCreative => ({
  id,
  size: '260x400',
  imageSrc: `/test-${id}.jpg`,
  altKey: `test.${id}`,
  campaign: 'test',
  contentId: id.toLowerCase(),
  partner: 'ihaq',
});

describe('bannerRotationStore', () => {
  beforeEach(() => {
    resetVerticalBannerRotation();
  });

  describe('default registered single banner', () => {
    it('always picks YearRecap2026_260 across loads', () => {
      const banner1 = getNextVerticalBannerCreative({ forceNew: true, random: () => 0 });
      expect(banner1?.id).toBe('YearRecap2026_260');

      const banner2 = getNextVerticalBannerCreative({ forceNew: true, random: () => 0.9 });
      expect(banner2?.id).toBe('YearRecap2026_260');
    });

    it('only includes the registered vertical banners in rotation', () => {
      const ids: string[] = [];
      for (let i = 0; i < 3; i++) {
        const banner = getNextVerticalBannerCreative({ forceNew: true, random: () => 0 });
        if (banner) {
          ids.push(banner.id);
        }
      }
      expect(new Set(ids)).toEqual(new Set([...VERTICAL_BANNER_IDS]));
    });

    it('gracefully filters out unknown or deleted banner IDs and picks available creatives', () => {
      const banner = getNextVerticalBannerCreative({
        forceNew: true,
        bannerIds: ['Old_Deleted_Banner', 'YearRecap2026_260'],
        random: () => 0,
      });
      expect(banner?.id).toBe('YearRecap2026_260');
    });
  });

  describe('continuous sequential rotation when multiple banners are configured', () => {
    const multiCreatives = {
      Banner_A: makeCreative('Banner_A'),
      Banner_B: makeCreative('Banner_B'),
      Banner_C: makeCreative('Banner_C'),
    };
    const multiIds = ['Banner_A', 'Banner_B', 'Banner_C'];

    it('rotates A -> B -> C -> A continuously when starting with A', () => {
      const banner1 = getNextVerticalBannerCreative({
        forceNew: true,
        random: () => 0,
        creativesById: multiCreatives,
        bannerIds: multiIds,
      });
      expect(banner1?.id).toBe('Banner_A');

      const banner2 = getNextVerticalBannerCreative({
        forceNew: true,
        creativesById: multiCreatives,
        bannerIds: multiIds,
      });
      expect(banner2?.id).toBe('Banner_B');

      const banner3 = getNextVerticalBannerCreative({
        forceNew: true,
        creativesById: multiCreatives,
        bannerIds: multiIds,
      });
      expect(banner3?.id).toBe('Banner_C');

      const banner4 = getNextVerticalBannerCreative({
        forceNew: true,
        creativesById: multiCreatives,
        bannerIds: multiIds,
      });
      expect(banner4?.id).toBe('Banner_A');
    });
  });

  it('keeps the same banner within a single page session without forceNew', () => {
    const bannerA = getNextVerticalBannerCreative({ random: () => 0 });
    expect(bannerA?.id).toBe('YearRecap2026_260');

    const bannerB = getNextVerticalBannerCreative();
    expect(bannerB?.id).toBe('YearRecap2026_260');

    const bannerC = getNextVerticalBannerCreative();
    expect(bannerC?.id).toBe('YearRecap2026_260');

    expect(getStoredRotationIndex()).toBe(0);
  });

  it('does not advance counters when advance is false', () => {
    const bannerA = getNextVerticalBannerCreative({ advance: false, random: () => 0 });
    expect(bannerA?.id).toBe('YearRecap2026_260');

    expect(window.localStorage.getItem(VERTICAL_ROTATION_INDEX_KEY)).toBeNull();
  });

  it('resets index when resetVerticalBannerRotation is called', () => {
    saveRotationIndex(1);
    expect(getStoredRotationIndex()).toBe(1);

    resetVerticalBannerRotation();
    expect(window.localStorage.getItem(VERTICAL_ROTATION_INDEX_KEY)).toBeNull();
    expect(getStoredRotationIndex()).toBeNull();
  });

  it('cleans up legacy widget/promo rotation storage keys on reset', () => {
    window.localStorage.setItem('pointauc_promo_vertical_widget_index', '2');
    window.localStorage.setItem('pointauc_promo_vertical_type_step', '1');
    window.localStorage.setItem('pointauc_promo_vertical_widget_step', '1');

    resetVerticalBannerRotation();

    expect(window.localStorage.getItem('pointauc_promo_vertical_widget_index')).toBeNull();
    expect(window.localStorage.getItem('pointauc_promo_vertical_type_step')).toBeNull();
    expect(window.localStorage.getItem('pointauc_promo_vertical_widget_step')).toBeNull();
  });
});
