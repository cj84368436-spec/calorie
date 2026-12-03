// Instagram에 영수증을 넘기고 시스템이 앱을 실제로 열었는지 반환한다.
import ExpoModulesCore
import UIKit

public final class ReceiptStoriesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReceiptStories")
    AsyncFunction("open") { (png: String, appId: String) async -> Bool in
      guard let data = Data(base64Encoded: png) else { return false }
      return await Self.open(data, appId: appId)
    }
  }

  @MainActor
  private static func open(_ png: Data, appId: String) async -> Bool {
    var target = URLComponents(string: "instagram-stories://share")
    target?.queryItems = [URLQueryItem(name: "source_application", value: appId)]
    guard let url = target?.url, UIApplication.shared.canOpenURL(url) else { return false }

    UIPasteboard.general.setItems([["com.instagram.sharedSticker.backgroundImage": png]],
      options: [.expirationDate: Date().addingTimeInterval(300), .localOnly: true])
    return await UIApplication.shared.open(url, options: [:])
  }
}
