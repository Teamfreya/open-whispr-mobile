#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(AppMinimize, NSObject)

RCT_EXTERN_METHOD(minimize:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(openURL:(NSString *)urlString resolve:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)

@end
