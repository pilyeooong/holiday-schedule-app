import React, { useEffect, useState } from 'react';
import { View, Platform } from 'react-native';

// Expo Go 환경에서는 네이티브 모듈 사용 불가 - safe import
let mobileAds, BannerAd, BannerAdSize, TestIds;
try {
  const googleMobileAds = require('react-native-google-mobile-ads');
  mobileAds = googleMobileAds.default;
  BannerAd = googleMobileAds.BannerAd;
  BannerAdSize = googleMobileAds.BannerAdSize;
  TestIds = googleMobileAds.TestIds;
} catch (error) {
  // Expo Go 환경에서는 AdMob 사용 불가
  console.log('AdMob 모듈 로드 실패 (Expo Go 환경일 수 있음)');
}

// Development vs Production 자동 전환
const adUnitId = __DEV__
  ? 'ca-app-pub-3940256099942544/2934735716' // Google 테스트 배너 ID
  : Platform.select({
      ios: 'ca-app-pub-2370970221825852/4283698270', // 실제 iOS Ad Unit ID
      android: 'ca-app-pub-3940256099942544/2934735716', // Android 테스트 ID
    });

export const AdBanner = () => {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initializeAdMob = async () => {
      if (!mobileAds) {
        console.log('⚠️ AdMob 모듈을 사용할 수 없습니다 (Expo Go 환경)');
        return;
      }

      try {
        await mobileAds().initialize();
        setIsInitialized(true);
        console.log('✅ AdMob 초기화 완료');
      } catch (error) {
        console.error('❌ AdMob 초기화 실패:', error);
        setIsInitialized(false);
      }
    };

    initializeAdMob();
  }, []);

  // 중요: 초기화 완료 전에는 null 반환
  // 로딩 UI를 표시하면 광고가 로드되지 않는 이슈 발생
  if (!isInitialized || !BannerAd) {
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
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => {
          console.log('✅ 광고 로드 성공');
        }}
        onAdFailedToLoad={(error) => {
          console.log('⚠️ 광고 로드 실패:', error.message);
        }}
      />
    </View>
  );
};
