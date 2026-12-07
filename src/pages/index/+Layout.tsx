import { useData } from "vike-react/useData";
import { DefaultLayout } from "~/components/Layout";
import type { PageData } from "~/utils/data";

/** The docs home, which draws its own heading and leaves out the page furniture. */
const HOME_CONTENT_PATH = "index/index.mdx";

export default function Layout({ children }: { children: React.ReactNode }) {
    const data = useData<PageData>();

    return (
        <DefaultLayout
            data={data}
            home={data.contentPath === HOME_CONTENT_PATH}
        >
            {children}
        </DefaultLayout>
    );
}
