# 영수증 스토리 공유 결과를 확인하는 앱 전용 Expo 모듈을 연결한다.
Pod::Spec.new do |s|
  s.name = 'ReceiptStories'
  s.version = '1.0.0'
  s.summary = 'Instagram Stories handoff for Calorie'
  s.homepage = 'https://github.com/cj84368436-spec/calorie'
  s.license = 'MIT'
  s.author = 'Calorie'
  s.source = { :git => 'https://github.com/cj84368436-spec/calorie.git' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
