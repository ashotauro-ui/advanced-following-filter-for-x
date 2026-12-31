"""Build both browser archives from the shared source."""
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent
out = root / "downloads"
out.mkdir(exist_ok=True)
for target in ("Chrome", "Firefox"):
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    if target == "Firefox":
        manifest["background"] = {"scripts": ["background.js"]}
        manifest["permissions"] = ["storage", "menus"]
        manifest["browser_specific_settings"] = json.loads(
            (root / "firefox.json").read_text(encoding="utf-8")
        )
    file = out / f"X.com-Following-Filter-and-Time-Limiter-{target}-v{manifest['version']}.zip"
    with ZipFile(file, "w") as archive:
        archive.writestr(ZipInfo("manifest.json"), json.dumps(manifest, indent=2), ZIP_DEFLATED)
        for name in ("timer.js", "filter.js", "settings.js", "popup.js", "popup.html", "GUIDE.txt", "background.js", *manifest["icons"].values()):
            archive.writestr(ZipInfo(name), (root / name).read_bytes(), ZIP_DEFLATED)
    with ZipFile(file) as archive:
        assert archive.testzip() is None
        for group in manifest["content_scripts"]:
            assert all(name in archive.namelist() for name in group["js"])
        assert manifest["options_ui"]["page"] in archive.namelist()
    print(file.name)
