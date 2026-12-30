import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import KakaoSDKAuth
import NaverThirdPartyLogin
import GoogleSignIn

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    if url.scheme == "mokjang" {
      return NaverThirdPartyLoginConnection.getSharedInstance().application(app, open: url, options: options)
    }
    if AuthApi.isKakaoTalkLoginUrl(url) {
      return AuthController.handleOpenUrl(url: url, options: options)
    }
    if GIDSignIn.sharedInstance.handle(url) {
      return true
    }
    return RCTLinkingManager.application(app, open: url, options: options)
  }
}

@objc(SceneDelegate)
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  private var reactNativeDelegate: ReactNativeDelegate?
  private var reactNativeFactory: RCTReactNativeFactory?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    let window = UIWindow(windowScene: windowScene)
#if DEBUG
    ReactNativeDelegate.persistMetroLaunchArguments()
#endif
    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()
    self.window = window
    (UIApplication.shared.delegate as? AppDelegate)?.window = window
    reactNativeDelegate = delegate
    reactNativeFactory = factory

    var launchOptions: [UIApplication.LaunchOptionsKey: Any] = [:]
    if let context = connectionOptions.urlContexts.first {
      launchOptions[.url] = context.url
    }
    factory.startReactNative(
      withModuleName: "MokjangMobile",
      in: window,
      launchOptions: launchOptions
    )
    self.scene(scene, openURLContexts: connectionOptions.urlContexts)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    guard let delegate = UIApplication.shared.delegate as? AppDelegate else { return }
    for context in contexts {
      var options: [UIApplication.OpenURLOptionsKey: Any] = [
        .openInPlace: context.options.openInPlace
      ]
      options[.sourceApplication] = context.options.sourceApplication
      options[.annotation] = context.options.annotation
      _ = delegate.application(UIApplication.shared, open: context.url, options: options)
    }
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
#if DEBUG
  static func persistMetroLaunchArguments() {
    let defaults = UserDefaults.standard
    let arguments = defaults.volatileDomain(forName: UserDefaults.argumentDomain)
    guard let host = arguments["RCT_jsLocation"] as? String, !host.isEmpty,
          let scheme = arguments["RCT_packager_scheme"] as? String,
          scheme == "http" || scheme == "https" else { return }

    defaults.set(host, forKey: "RCT_jsLocation")
    defaults.set(scheme, forKey: "RCT_packager_scheme")
  }
#endif

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    let settings = RCTBundleURLProvider.sharedSettings()
    if let host = settings.jsLocation, !host.isEmpty, settings.packagerScheme == "https" {
      // On a tunnel, a transient status check must not switch the app to the LAN.
      return RCTBundleURLProvider.jsBundleURL(
        forBundleRoot: "index",
        packagerHost: host,
        packagerScheme: "https",
        enableDev: settings.enableDev,
        enableMinification: settings.enableMinification,
        inlineSourceMap: settings.inlineSourceMap,
        modulesOnly: false,
        runModule: true
      )
    }
    return settings.jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
