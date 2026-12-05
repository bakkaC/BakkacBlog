import type { ReactNode } from 'react';
import { Categories } from '../home/Categories';
import HomeCardBackdrop from '../home/HomeCardBackdrop';
import { LatestPosts } from '../home/LatestPosts';
import { ProfileCard } from '../home/ProfileCard';
import type {
  HomeAccordionLatestByCollection,
  HomeCategoryItem,
  HomePostItem,
} from '../home/types';

interface HomePageProps {
  baseUrl: string;
  latestPosts: HomePostItem[];
  accordionLatest: HomeAccordionLatestByCollection;
  categories: HomeCategoryItem[];
  /** Mount the ambient underlay bloom (homepage). */
  showBackdrop?: boolean;
}

export default function HomePage({
  baseUrl,
  latestPosts,
  accordionLatest,
  categories,
  showBackdrop = true,
}: HomePageProps): ReactNode {
  return (
    <>
      {/*
        Temporarily off so we can judge the page without the foliage gobo /
        key-light wash. Restore `home-leaf-shadow` + `home-light-wash` when done.
      */}
      {showBackdrop ? <HomeCardBackdrop baseUrl={baseUrl} /> : null}
      <section className="relative z-10 px-6 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
        {/* Card is 6xl by default and steps up to 7xl only on large displays (2xl, 1536px+). */}
        <div className="relative z-10 mx-auto max-w-6xl 2xl:max-w-7xl">
          <div className="profile-card-stage-wrap relative overflow-visible [--cut-size:72px] md:[--cut-size:88px] lg:[--cut-size:120px]">
            <ProfileCard baseUrl={baseUrl} accordionLatest={accordionLatest} />
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="mt-8 grid gap-8 pt-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <LatestPosts posts={latestPosts} />
            <Categories categories={categories} />
          </div>
        </div>
      </section>
    </>
  );
}
