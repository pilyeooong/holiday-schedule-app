import React, { useEffect, useState, useRef } from 'react';
import { View, Platform } from 'react-native';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';

// Expo Go 환경에서는 네이티브 모듈 사용 불가 - safe import
let mobileAds, BannerAd, BannerAdSize, InterstitialAd, AdEventType;
try {
  const googleMobileAds = require('react-native-google-mobile-ads');
  mobileAds = googleMobileAds.default;
  BannerAd = googleMobileAds.BannerAd;
  BannerAdSize = googleMobileAds.BannerAdSize;
  InterstitialAd = googleMobileAds.InterstitialAd;
  AdEventType = googleMobileAds.AdEventType;
} catch (error) {
  console.log('AdMob 모듈 로드 실패 (Expo Go 환경일 수 있음)');
}

// Development vs Production 자동 전환
const bannerAdUnitId = __DEV__
  ? 'ca-app-pub-3940256099942544/2934735716' // Google 테스트 배너 ID
  : Platform.select({
      ios: 'ca-app-pub-2370970221825852/4283698270', // 실제 iOS Ad Unit ID
      // TODO: 앱 출시 전 실제 Android Ad Unit ID로 교체 필요
      // (현재 Google 테스트 ID 사용 중 - 수익 발생 안 됨)
      android: 'ca-app-pub-3940256099942544/2934735716',
    });

const interstitialAdUnitId = __DEV__
  ? 'ca-app-pub-3940256099942544/1033173712' // Google 테스트 전면광고 ID
  : Platform.select({
      ios: 'ca-app-pub-2370970221825852/1623861097', // 실제 iOS 전면광고 ID
      // TODO: 앱 출시 전 실제 Android 전면광고 ID로 교체 필요
      android: 'ca-app-pub-3940256099942544/1033173712',
    });

// ─── 광고 SDK 중앙 초기화 (ATT → SDK init, 앱 전체에서 1회만 실행) ───
let _adsInitialized = false;
let _nonPersonalized = true;
let _initPromise = null;

const initializeAdsOnce = async () => {
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    if (!mobileAds) {
      console.log('⚠️ AdMob 모듈을 사용할 수 없습니다 (Expo Go 환경)');
      return false;
    }

    try {
      // 1. 앱 콘텐츠가 먼저 표시된 후 ATT 팝업 노출 (Apple 정책 준수)
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // 2. iOS ATT 권한 요청 (광고 로드 전에 반드시 완료)
      if (Platform.OS === 'ios') {
        const { status } = await requestTrackingPermissionsAsync();
        _nonPersonalized = status !== 'granted';
        console.log(`📋 ATT 상태: ${status}`);
      } else {
        _nonPersonalized = false;
      }

      // 3. MobileAds SDK 초기화
      await mobileAds().initialize();
      _adsInitialized = true;
      console.log('✅ AdMob 초기화 완료');
      return true;
    } catch (error) {
      console.error('❌ AdMob 초기화 실패:', error);
      return false;
    }
  })();

  return _initPromise;
};

// ─── 전면광고 훅 (콘텐츠 표시 후 지연 노출, 세션당 1회) ───
// 콘텐츠가 완전히 렌더링된 후 호출해야 함
// Google AdMob 정책: 앱 로드 중/직후 전면광고 금지
// Apple 정책: 콘텐츠가 보이는 상태에서 자연스러운 전환점에 표시
const INTERSTITIAL_DELAY_MS = 3000; // 콘텐츠 표시 후 3초 대기

export const useInterstitialAd = () => {
  const shownRef = useRef(false);

  const showInterstitial = async () => {
    if (!InterstitialAd || !AdEventType || shownRef.current) return;

    // SDK 초기화 완료까지 대기 (ATT 포함)
    const initialized = await initializeAdsOnce();
    if (!initialized || shownRef.current) return;

    // 콘텐츠가 충분히 표시된 후 전면광고 노출 (정책 준수)
    await new Promise((resolve) => setTimeout(resolve, INTERSTITIAL_DELAY_MS));
    if (shownRef.current) return;

    const interstitial = InterstitialAd.createForAdRequest(interstitialAdUnitId, {
      requestNonPersonalizedAdsOnly: _nonPersonalized,
    });

    const loadedListener = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      shownRef.current = true;
      interstitial.show();
      loadedListener();
    });

    const errorListener = interstitial.addAdEventListener(AdEventType.ERROR, (error) => {
      console.log('⚠️ 전면광고 로드 실패:', error.message);
      errorListener();
    });

    interstitial.load();
  };

  return { showInterstitial };
};

// ─── 배너 광고 컴포넌트 ───
export const AdBanner = () => {
  const [isAdReady, setIsAdReady] = useState(false);
  const [nonPersonalized, setNonPersonalized] = useState(true);
  const initStarted = useRef(false);

  useEffect(() => {
    if (initStarted.current) return;
    initStarted.current = true;

    const init = async () => {
      const success = await initializeAdsOnce();
      if (success) {
        setNonPersonalized(_nonPersonalized);
        setIsAdReady(true);
      }
    };

    init();
  }, []);

  if (!isAdReady || !BannerAd) {
    return null;
  }

  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: 'transparent',
        paddingVertical: 10,
        minHeight: 70,
        justifyContent: 'center',
      }}
    >
      <BannerAd
        unitId={bannerAdUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: nonPersonalized,
        }}
        onAdLoaded={() => {
          console.log('✅ 배너 광고 로드 성공');
        }}
        onAdFailedToLoad={(error) => {
          console.log('⚠️ 배너 광고 로드 실패:', error.message);
        }}
      />
    </View>
  );
};
