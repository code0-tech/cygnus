import "@code0-tech/cygnus-cms/admin.css"
import "@code0-tech/cygnus-cms/portable.css"
export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    )
}
export const dynamic = "force-dynamic"
