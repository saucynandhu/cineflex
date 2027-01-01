import CryptoKit
import Foundation

// sign new <key file>            makes a key and prints its public half
// sign public <key file>         prints the public half
// sign sign <key file> <text>    prints the signature
let args = CommandLine.arguments
let file = URL(fileURLWithPath: args[2])
if args[1] == "new" {
    guard !FileManager.default.fileExists(atPath: file.path) else { fatalError("There is already a key") }
    let key = Curve25519.Signing.PrivateKey()
    FileManager.default.createFile(atPath: file.path, contents: Data(key.rawRepresentation.base64EncodedString().utf8), attributes: [.posixPermissions: 0o600])
}
let text = try String(contentsOf: file, encoding: .utf8).trimmingCharacters(in: .whitespacesAndNewlines)
let key = try Curve25519.Signing.PrivateKey(rawRepresentation: Data(base64Encoded: text)!)
print(args[1] == "sign" ? try key.signature(for: Data(args[3].utf8)).base64EncodedString() : key.publicKey.rawRepresentation.base64EncodedString())
