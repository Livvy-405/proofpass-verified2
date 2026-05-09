import textwrap

OUTPUT_PATH = "docs/solana-devnet-plan.pdf"

TITLE = "Solana Devnet Wallet Adapter Integration Plan"

SECTIONS = [
    (
        "Goals",
        [
            "Connect Phantom wallet on Solana devnet.",
            "Mint NFT-style credentials with verifiable metadata.",
            "Support verification by mint address or credential ID.",
        ],
    ),
    (
        "Phase 1 - Dependencies and Providers",
        [
            "Install: @solana/web3.js, @solana/wallet-adapter-react,",
            "@solana/wallet-adapter-react-ui, @solana/wallet-adapter-wallets.",
            "Add a ConnectionProvider + WalletProvider at app root.",
            "Use clusterApiUrl('devnet') and Phantom adapter.",
        ],
    ),
    (
        "Phase 2 - Wallet UX",
        [
            "Add wallet connect button in the header or dashboard.",
            "Expose connection state in the issuer flow.",
        ],
    ),
    (
        "Phase 3 - Credential Metadata",
        [
            "Define a JSON schema for credential metadata.",
            "Store metadata off-chain (nft.storage or S3/Vercel Blob).",
            "Include issuer, recipient, and programmatic credential ID.",
        ],
    ),
    (
        "Phase 4 - Minting Approach",
        [
            "Option A (recommended): server-assisted minting.",
            "- Create an /api/mint endpoint to sign and submit the mint tx.",
            "- Client requests mint with metadata URI and recipient wallet.",
            "Option B: client-only minting.",
            "- All signing occurs in the browser; issuer pays fees.",
            "- More wallet prompts and error handling required.",
        ],
    ),
    (
        "Phase 5 - Verification",
        [
            "On verify page, fetch the NFT by mint address.",
            "Resolve metadata URI and render credential details.",
            "Show devnet explorer links for transparency.",
        ],
    ),
    (
        "Devnet Readiness",
        [
            "Use devnet RPC and request airdrops for test wallets.",
            "Create a sample issuer flow to mint a test credential.",
            "Validate verification against devnet metadata.",
        ],
    ),
    (
        "Open Decisions",
        [
            "Confirm metadata storage provider.",
            "Confirm whether to implement server-assisted minting now.",
        ],
    ),
]


def _escape_pdf_text(text):
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap_lines(lines, width=88):
    wrapped = []
    for line in lines:
        wrapped.extend(textwrap.wrap(line, width=width) or [""])
    return wrapped


def build_pdf_lines():
    lines = [TITLE, "", "Date: May 8, 2026", ""]
    for heading, items in SECTIONS:
        lines.append(heading)
        for item in items:
            lines.append("- " + item)
        lines.append("")
    return _wrap_lines(lines)


def generate_pdf(path, lines):
    # Basic PDF: 1 page, Helvetica, 11pt, simple text stream.
    page_width = 612
    page_height = 792
    left_margin = 54
    top_margin = 72
    leading = 14

    content_lines = []
    y = page_height - top_margin
    for line in lines:
        if y < 54:
            break
        content_lines.append("%d %d Td (%s) Tj" % (left_margin, y, _escape_pdf_text(line)))
        y -= leading

    content_stream = "BT\n/F1 11 Tf\n" + "\n".join(content_lines) + "\nET"
    content_bytes = content_stream.encode("ascii")

    objects = []
    offsets = []

    def add_object(obj):
        offsets.append(sum(len(o) for o in objects))
        objects.append(obj)

    add_object(b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
    add_object(
        ("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n").encode("ascii")
    )
    add_object(
        (
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %d %d] "
            "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
            % (page_width, page_height)
        ).encode("ascii")
    )
    add_object(b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n")
    add_object(
        (
            "5 0 obj\n<< /Length %d >>\nstream\n" % len(content_bytes)
        ).encode("ascii")
        + content_bytes
        + b"\nendstream\nendobj\n"
    )

    xref_offset = sum(len(o) for o in objects)
    xref_entries = ["0000000000 65535 f \n"]
    for off in offsets:
        xref_entries.append("%010d 00000 n \n" % off)

    trailer = (
        "trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n"
        % (len(objects) + 1, xref_offset)
    )

    with open(path, "wb") as handle:
        handle.write(b"%PDF-1.4\n")
        for obj in objects:
            handle.write(obj)
        handle.write(b"xref\n0 %d\n" % (len(objects) + 1))
        handle.write("".join(xref_entries).encode("ascii"))
        handle.write(trailer.encode("ascii"))


if __name__ == "__main__":
    pdf_lines = build_pdf_lines()
    generate_pdf(OUTPUT_PATH, pdf_lines)
    print("Wrote", OUTPUT_PATH)
