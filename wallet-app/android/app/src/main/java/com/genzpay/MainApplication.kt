package com.genzpay

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.common.annotations.UnstableReactNativeAPI
import com.facebook.react.defaults.DefaultComponentsRegistry
import com.facebook.react.defaults.DefaultReactHostDelegate
import com.facebook.react.defaults.DefaultTurboModuleManagerDelegate
import com.facebook.react.fabric.ComponentFactory
import com.facebook.react.runtime.ReactHostImpl
import com.facebook.react.runtime.hermes.HermesInstance
import com.genzpay.share.FileSharePackage
import com.genzpay.update.AppUpdatePackage
import com.genzpay.update.UpdatableBundleLoader

class MainApplication : Application(), ReactApplication {

  @OptIn(UnstableReactNativeAPI::class)
  override val reactHost: ReactHost by lazy {
    val delegate =
      DefaultReactHostDelegate(
        jsMainModulePath = "index",
        jsBundleLoader = UpdatableBundleLoader(applicationContext),
        reactPackages =
          PackageList(this).packages.apply {
            add(FileSharePackage())
            add(AppUpdatePackage())
          },
        jsRuntimeFactory = HermesInstance(),
        turboModuleManagerDelegateBuilder = DefaultTurboModuleManagerDelegate.Builder(),
      )
    val componentFactory = ComponentFactory()
    DefaultComponentsRegistry.register(componentFactory)
    ReactHostImpl(applicationContext, delegate, componentFactory, true, BuildConfig.DEBUG)
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
