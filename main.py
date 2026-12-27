#!/usr/bin/env python3
"""Copy entry.png located next to this script into /output/entry.png."""

from pathlib import Path
import shutil


def resolve_source() -> Path:
    """Locate entry.png next to main.py regardless of the working directory."""
    script_path = Path(__file__)
    for directory in (script_path.resolve().parent, script_path.absolute().parent):
        candidate = directory / "entry.png"
        if candidate.is_file():
            return candidate
    raise FileNotFoundError(
        f"entry.png not found next to {script_path.resolve()}"
    )


def main() -> None:
    src = resolve_source()
    dst_dir = Path("/output")
    dst_dir.mkdir(parents=True, exist_ok=True)
    dst = dst_dir / "entry.png"
    # Skip copying if source and destination already resolve to the same file.
    if src.resolve() != dst.resolve():
        shutil.copyfile(src, dst)


if __name__ == "__main__":
    main()
