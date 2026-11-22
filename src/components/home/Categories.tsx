import type { HomeCategoryItem } from './types';

interface CategoriesProps {
  categories: HomeCategoryItem[];
}

export function Categories({ categories }: CategoriesProps) {
  return (
    <section>
      <div className="flex items-center gap-3 text-xs uppercase text-slate-500">
        <span>Categories</span>
        <span className="h-px flex-1 bg-slate-300" />
      </div>

      <div className="mt-5 max-h-72 overflow-y-auto overscroll-contain">
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[13px] leading-5 text-slate-700">
          {categories.map((category) => (
            <a
              key={category.tag}
              href={category.href}
              className="inline-flex items-baseline gap-1.5 transition-colors hover:text-slate-950"
            >
              <span className="font-medium">#{category.tag}</span>
              <span className="text-[11px] text-slate-400">{category.count}</span>
            </a>
          ))}
        </div>
      </div>
      <div className="mt-5 h-px bg-slate-300" aria-hidden="true" />
    </section>
  );
}
