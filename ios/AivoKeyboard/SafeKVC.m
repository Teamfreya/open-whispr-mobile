#import "SafeKVC.h"

@implementation SafeKVC

+ (id)valueForKey:(NSString *)key onObject:(id)obj {
    @try {
        return [obj valueForKey:key];
    } @catch (NSException *exception) {
        return nil;
    }
}

@end
