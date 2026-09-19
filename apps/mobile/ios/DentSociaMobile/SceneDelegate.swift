import UIKit
import React

// iOS 27 SDK enforces UIScene adoption — an app that only builds its window in
// AppDelegate now hard-crashes on launch (UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption)
// instead of just logging a warning like on iOS 26. This delegate owns the window/scene;
// AppDelegate still builds the React Native factory, this just hands it a scene-backed window.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    guard let appDelegate = UIApplication.shared.delegate as? AppDelegate,
          let factory = appDelegate.reactNativeFactory
    else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window

    factory.startReactNative(
      withModuleName: "DentSociaMobile",
      in: window,
      launchOptions: nil
    )
  }
}
