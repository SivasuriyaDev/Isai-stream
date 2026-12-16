import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
const appBuildGradlePath = path.join(androidDir, 'app', 'build.gradle');
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');

if (!fs.existsSync(androidDir)) {
  console.error('Android project folder not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Patch AndroidManifest.xml with required permissions & cleartext traffic support
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf-8');

  const requiredPermissions = [
    '<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
    '<uses-permission android:name="android.permission.WAKE_LOCK" />',
  ];

  for (const perm of requiredPermissions) {
    const permNameMatch = perm.match(/android:name="([^"]+)"/);
    if (permNameMatch && !manifest.includes(permNameMatch[1])) {
      manifest = manifest.replace(
        '<application',
        `    ${perm}\n\n    <application`
      );
    }
  }

  if (!manifest.includes('android:usesCleartextTraffic=')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:usesCleartextTraffic="true"'
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf-8');
  console.log('Updated AndroidManifest.xml');
}

// 2. Copy PWA icon assets into Android mipmap directories
const icon192 = path.join(root, 'public', 'pwa-192x192.png');
const icon512 = path.join(root, 'public', 'pwa-512x512.png');

if (fs.existsSync(resDir) && (fs.existsSync(icon192) || fs.existsSync(icon512))) {
  // Remove adaptive icon XMLs so PNG launcher icons are used consistently
  const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  if (fs.existsSync(anyDpiDir)) {
    fs.rmSync(anyDpiDir, { recursive: true, force: true });
  }

  const mipmaps = [
    { dir: 'mipmap-mdpi', src: fs.existsSync(icon192) ? icon192 : icon512 },
    { dir: 'mipmap-hdpi', src: fs.existsSync(icon192) ? icon192 : icon512 },
    { dir: 'mipmap-xhdpi', src: fs.existsSync(icon192) ? icon192 : icon512 },
    { dir: 'mipmap-xxhdpi', src: fs.existsSync(icon512) ? icon512 : icon192 },
    { dir: 'mipmap-xxxhdpi', src: fs.existsSync(icon512) ? icon512 : icon192 },
  ];

  for (const { dir, src } of mipmaps) {
    const targetDir = path.join(resDir, dir);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.copyFileSync(src, path.join(targetDir, 'ic_launcher.png'));
    fs.copyFileSync(src, path.join(targetDir, 'ic_launcher_round.png'));
  }
  console.log('Copied IsaiStream launcher icons into Android mipmap resources');
}

// 3. Optionally patch versionCode / versionName from CI environment variables
if (fs.existsSync(appBuildGradlePath)) {
  let gradle = fs.readFileSync(appBuildGradlePath, 'utf-8');
  const versionCode = process.env.ANDROID_VERSION_CODE;
  const versionName = process.env.ANDROID_VERSION_NAME;

  if (versionCode && /^\d+$/.test(versionCode)) {
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  }
  if (versionName && versionName.trim()) {
    const safeVersionName = versionName.trim().replace(/[^a-zA-Z0-9._-]/g, '');
    gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${safeVersionName}"`);
  }

  fs.writeFileSync(appBuildGradlePath, gradle, 'utf-8');
  console.log('Updated Android build.gradle metadata');
}
