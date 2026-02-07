#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

@interface SafeKVC : NSObject
+ (id _Nullable)valueForKey:(NSString *)key onObject:(id)obj;
@end

NS_ASSUME_NONNULL_END
