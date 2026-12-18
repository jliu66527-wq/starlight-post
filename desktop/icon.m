#import <AppKit/AppKit.h>

// 直接用系统的 SVG 解码器栅格化各倍率，无需额外的构建依赖。
int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc != 3) return 2;
        NSImage *art = [[NSImage alloc] initWithContentsOfFile:@(argv[1])];
        if (!art) return 1;
        for (NSNumber *base in @[@16, @32, @128, @256, @512]) {
            for (int scale = 1; scale <= 2; ++scale) {
                int w = base.intValue * scale;
                NSString *name = [NSString stringWithFormat:@"icon_%@x%@%@.png", base, base, scale == 1 ? @"" : @"@2x"];
                NSBitmapImageRep *bitmap = [[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL
                  pixelsWide:w pixelsHigh:w bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO
                  colorSpaceName:NSCalibratedRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
                [NSGraphicsContext saveGraphicsState];
                NSGraphicsContext.currentContext = [NSGraphicsContext graphicsContextWithBitmapImageRep:bitmap];
                NSGraphicsContext.currentContext.imageInterpolation = NSImageInterpolationHigh;
                [art drawInRect:NSMakeRect(0, 0, w, w) fromRect:NSZeroRect operation:NSCompositingOperationCopy fraction:1];
                [NSGraphicsContext restoreGraphicsState];
                NSData *png = [bitmap representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
                if (![png writeToFile:[@(argv[2]) stringByAppendingPathComponent:name] atomically:YES]) return 1;
            }
        }
    }
    return 0;
}
