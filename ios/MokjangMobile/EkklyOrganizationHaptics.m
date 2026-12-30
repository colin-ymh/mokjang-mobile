#import <React/RCTBridgeModule.h>
#import <UIKit/UIKit.h>

@interface EkklyOrganizationHaptics : NSObject <RCTBridgeModule>
@property(nonatomic, strong) UIImpactFeedbackGenerator *feedback;
@end

@implementation EkklyOrganizationHaptics

RCT_EXPORT_MODULE()

RCT_EXPORT_METHOD(prepare)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    self.feedback = [[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleMedium];
    [self.feedback prepare];
  });
}

RCT_EXPORT_METHOD(impact)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    UIImpactFeedbackGenerator *feedback = self.feedback ?: [[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleMedium];
    [feedback impactOccurred];
    self.feedback = nil;
  });
}

@end
