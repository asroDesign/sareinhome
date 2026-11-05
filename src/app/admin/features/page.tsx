import { db } from "@/db";
import { categories, categoryFeatures, featureDefinitions } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Card, PageHeader } from "../_ui";
import FeaturesManager from "./FeaturesManager";

export const dynamic = "force-dynamic";

export default async function FeaturesAdminPage() {
  const [feats, cats, links] = await Promise.all([
    db.select().from(featureDefinitions).orderBy(asc(featureDefinitions.sortOrder), asc(featureDefinitions.id)),
    db.select().from(categories).orderBy(asc(categories.id)),
    db.select().from(categoryFeatures),
  ]);
  void eq;

  const linkedByCat = new Map<number, Set<number>>();
  for (const l of links) {
    if (!linkedByCat.has(l.categoryId)) linkedByCat.set(l.categoryId, new Set());
    linkedByCat.get(l.categoryId)!.add(l.featureId);
  }
  const categoriesWithFeatures = cats.map((c) => ({
    id: c.id, name: c.name, slug: c.slug, icon: c.icon,
    features: Array.from(linkedByCat.get(c.id) ?? []),
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت امکانات و اتصال به دسته‌ها" icon="Sparkles" subtitle={`${toFa(feats.length)} امکان — ${toFa(cats.length)} دسته`} />
      <Card>
        <div className="mb-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <Icon name="Lightbulb" size={17} className="mt-0.5 shrink-0 text-amber-600" /> امکانات را تعریف کنید و برای هر دسته انتخاب نمایید که چه امکاناتی به آگهی‌های آن دسته نمایش داده شود.
        </div>
        <FeaturesManager
          features={feats.map((f) => ({ id: f.id, key: f.key, label: f.label, groupName: f.groupName, icon: f.icon }))}
          categories={categoriesWithFeatures}
        />
      </Card>
    </div>
  );
}
