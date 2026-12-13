import { add, quote, type Report } from './findings.ts';

interface TypeRule {
  required: string[];
  recommended: string[];
}

const t = (required: string, recommended = ''): TypeRule => ({
  required: required.split(' ').filter(Boolean),
  recommended: recommended.split(' ').filter(Boolean),
});

const LOCAL = t('name address', 'telephone url geo openingHoursSpecification priceRange');
const ARTICLE = t('', 'headline image datePublished dateModified author');

const TYPES: Record<string, TypeRule> = {
  Article: ARTICLE,
  BlogPosting: ARTICLE,
  NewsArticle: ARTICLE,
  Organization: t('', 'name url logo'),
  WebSite: t('name url'),
  BreadcrumbList: t('itemListElement'),
  Product: t('name'),
  Event: t('name startDate location'),
  JobPosting: t('title description datePosted hiringOrganization'),
  VideoObject: t('name thumbnailUrl uploadDate'),
};

const LOCAL_TYPES = new Set(
  ('LocalBusiness Store HomeAndConstructionBusiness ProfessionalService MovingCompany FurnitureStore Electrician ' +
    'Plumber HVACBusiness HousePainter Locksmith RoofingContractor GeneralContractor AutomotiveBusiness AutoRepair ' +
    'Dentist MedicalBusiness MedicalClinic Restaurant FoodEstablishment CafeOrCoffeeShop Bakery LegalService ' +
    'RealEstateAgent BeautySalon HealthAndBeautyBusiness Hotel LodgingBusiness FinancialService SelfStorage ' +
    'RecyclingCenter TravelAgency ElectronicsStore HardwareStore ClothingStore DryCleaningOrLaundry').split(' '),
);

const RETIRED = new Set([
  'FAQPage', 'HowTo', 'SpecialAnnouncement', 'EstimatedSalary', 'OccupationAggregationByEmployer', 'SearchAction',
]);

type Node = Record<string, unknown>;

const isNode = (value: unknown): value is Node => !!value && typeof value === 'object' && !Array.isArray(value);
const typesOf = (node: Node): string[] => [node['@type']].flat().filter((x): x is string => typeof x === 'string');
const has = (node: Node, key: string): boolean => {
  const value = node[key];
  return value !== undefined && value !== null && value !== '' && !(Array.isArray(value) && !value.length);
};

function walk(value: unknown, visit: (node: Node) => void, depth = 0): void {
  if (depth > 20) return;
  if (Array.isArray(value)) return value.forEach((v) => walk(v, visit, depth + 1));
  if (!isNode(value)) return;
  visit(value);
  Object.values(value).forEach((v) => walk(v, visit, depth + 1));
}

/** Checks JSON-LD blocks and returns the types found. */
export function checkJsonLd(blocks: string[], url: string, report: Report): string[] {
  const found = new Set<string>();
  const parsed: unknown[] = [];
  for (const block of blocks) {
    try {
      parsed.push(JSON.parse(block));
    } catch (error) {
      add(report, 'jsonld-invalid', url, quote((error as Error).message));
    }
  }

  walk(parsed, (node) => {
    for (const type of typesOf(node)) {
      found.add(type);
      if (RETIRED.has(type)) add(report, 'sd-retired', url, type);

      const isLocal = LOCAL_TYPES.has(type);
      // A node holding only @type, @id and a name is a reference, not a description of the thing.
      const isReference = Object.keys(node).filter((k) => !k.startsWith('@')).length <= 1;
      const rule = isLocal ? LOCAL : TYPES[type];
      if (rule && !isReference) {
        for (const key of rule.required) if (!has(node, key)) add(report, 'sd-required-missing', url, `${type}: ${key}`);
        for (const key of rule.recommended) {
          if (!has(node, key)) add(report, 'sd-recommended-missing', url, `${type}: ${key}`);
        }
      }

      if ((isLocal || type === 'Organization') && (has(node, 'aggregateRating') || has(node, 'review'))) {
        add(report, 'sd-self-review', url, `${type}: check that this is not a rating of your own business`);
      }

      if (type === 'BreadcrumbList') {
        const items = [node['itemListElement']].flat().filter(isNode);
        if (items.length < 2) add(report, 'sd-required-missing', url, 'BreadcrumbList: at least two ListItem entries');
        items.forEach((item, index) => {
          if (!has(item, 'position')) add(report, 'sd-required-missing', url, `ListItem ${index + 1}: position`);
          const target = item['item'];
          if (!has(item, 'name') && !(isNode(target) && has(target, 'name'))) {
            add(report, 'sd-required-missing', url, `ListItem ${index + 1}: name`);
          }
          if (!has(item, 'item') && index < items.length - 1) {
            add(report, 'sd-required-missing', url, `ListItem ${index + 1}: item`);
          }
        });
      }

      if (type === 'Product' && !['offers', 'review', 'aggregateRating'].some((k) => has(node, k))) {
        add(report, 'sd-required-missing', url, 'Product: one of offers, review, aggregateRating');
      }
      if (type === 'JobPosting' && !has(node, 'jobLocation') && !has(node, 'applicantLocationRequirements')) {
        add(report, 'sd-required-missing', url, 'JobPosting: jobLocation');
      }
      if (type === 'AggregateRating') {
        if (!has(node, 'ratingValue')) add(report, 'sd-required-missing', url, 'AggregateRating: ratingValue');
        if (!has(node, 'ratingCount') && !has(node, 'reviewCount')) {
          add(report, 'sd-required-missing', url, 'AggregateRating: ratingCount or reviewCount');
        }
      }
    }
  });
  return [...found];
}
