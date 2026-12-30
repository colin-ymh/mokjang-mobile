#import <React/RCTViewManager.h>
#import <UIKit/UIKit.h>

@interface NativeGlassViewManager : RCTViewManager
@end

@implementation NativeGlassViewManager

RCT_EXPORT_MODULE(NativeGlassView)

- (UIView *)view
{
  UIView *container = [[UIView alloc] initWithFrame:CGRectZero];
  container.userInteractionEnabled = NO;

  if (@available(iOS 26.0, *)) {
    UIGlassEffect *glass = [UIGlassEffect effectWithStyle:UIGlassEffectStyleClear];
    glass.interactive = NO;
    glass.tintColor = [UIColor.systemGrayColor colorWithAlphaComponent:0.16];
    UIVisualEffectView *surface = [[UIVisualEffectView alloc] initWithEffect:glass];
    surface.cornerConfiguration = [UICornerConfiguration capsuleConfiguration];
    surface.translatesAutoresizingMaskIntoConstraints = NO;
    [container addSubview:surface];
    [NSLayoutConstraint activateConstraints:@[
      [surface.topAnchor constraintEqualToAnchor:container.topAnchor],
      [surface.leadingAnchor constraintEqualToAnchor:container.leadingAnchor],
      [surface.bottomAnchor constraintEqualToAnchor:container.bottomAnchor],
      [surface.trailingAnchor constraintEqualToAnchor:container.trailingAnchor],
    ]];
  }

  return container;
}

@end

@interface EkklyGlassButton : UIButton
@property (nonatomic, copy) RCTDirectEventBlock onGlassPress;
@end

@implementation EkklyGlassButton

- (void)sendGlassPress
{
  if (self.onGlassPress) {
    self.onGlassPress(@{});
  }
}

@end

@interface NativeGlassButtonManager : RCTViewManager
@end

@implementation NativeGlassButtonManager

RCT_EXPORT_MODULE(NativeGlassButton)

RCT_EXPORT_VIEW_PROPERTY(onGlassPress, RCTDirectEventBlock)
RCT_REMAP_VIEW_PROPERTY(glassEnabled, enabled, BOOL)
RCT_REMAP_VIEW_PROPERTY(glassLabel, accessibilityLabel, NSString)

- (UIView *)view
{
  EkklyGlassButton *button = [EkklyGlassButton buttonWithType:UIButtonTypeSystem];
  button.isAccessibilityElement = YES;
  [button addTarget:button action:@selector(sendGlassPress) forControlEvents:UIControlEventPrimaryActionTriggered];

  if (@available(iOS 26.0, *)) {
    UIButtonConfiguration *configuration = [UIButtonConfiguration clearGlassButtonConfiguration];
    configuration.cornerStyle = UIButtonConfigurationCornerStyleCapsule;
    button.configuration = configuration;
  }

  return button;
}

@end
