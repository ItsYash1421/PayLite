#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(AppUpdate, NSObject)

RCT_EXTERN_METHOD(launchInfo : (RCTPromiseResolveBlock)resolve rejecter : (RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(restart)

@end
