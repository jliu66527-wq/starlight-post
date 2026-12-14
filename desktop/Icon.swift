import Foundation
import ImageIO
import UniformTypeIdentifiers

// 仅用于打包，直接写入 macOS 支持的 PNG 格式 ICNS 条目，无需窗口服务。
func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

func chunk(_ type: String, _ payload: Data) -> Data {
    var record = Data(type.utf8)
    withUnsafeBytes(of: UInt32(payload.count + 8).bigEndian) { record.append(contentsOf: $0) }
    record.append(payload)
    return record
}

guard CommandLine.arguments.count == 3 else { fail("用法：swift Icon.swift icon.png AppIcon.icns") }
let input = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])
guard let source = CGImageSourceCreateWithURL(input as CFURL, nil),
      let image = CGImageSourceCreateImageAtIndex(source, 0, nil),
      image.width == 1024, image.height == 1024 else {
    fail("请使用 1024 × 1024 像素的 icon.png。")
}

let sizes = [(16, ["icp4"]), (32, ["icp5", "ic11"]), (64, ["icp6", "ic12"]),
             (128, ["ic07"]), (256, ["ic08", "ic13"]), (512, ["ic09", "ic14"]),
             (1024, ["ic10"])]
var records = Data()
for (side, tags) in sizes {
    let options: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                    kCGImageSourceThumbnailMaxPixelSize: side]
    let png = NSMutableData()
    guard let thumbnail = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary),
          let writer = CGImageDestinationCreateWithData(png, UTType.png.identifier as CFString, 1, nil)
    else { fail("生成图标失败。") }
    CGImageDestinationAddImage(writer, thumbnail, nil)
    guard CGImageDestinationFinalize(writer) else { fail("编码图标失败。") }
    for tag in tags { records.append(chunk(tag, png as Data)) }
}
try chunk("icns", records).write(to: output)
