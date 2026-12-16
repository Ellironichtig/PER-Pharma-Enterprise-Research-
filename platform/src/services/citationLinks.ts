import type { SourceCitation } from './sourceIndex';

/**
 * Best-effort in-app navigation target for a reverse citation. Pages accept
 * `focus`, `node`, `element`, `id` or `risk` query parameters to scroll to a
 * section or open the matching detail drawer.
 */
export function citationPath(citation: SourceCitation): string | null {
  const path = citation.recordPath || citation.fieldPath;
  switch (citation.moduleId) {
    case 'project':
      return '/';
    case 'overview': {
      if (path.includes('identity')) return '/company?focus=company-identity';
      if (path.includes('snapshot') || path.includes('segments') || path.includes('main_competitors')) {
        return '/company?focus=company-financials';
      }
      if (path.includes('employees') || path.includes('rd')) return '/company?focus=company-rd';
      if (path.includes('manufacturing') || path.includes('bases') || path.includes('quality_public_highlights')) {
        return '/company?focus=company-manufacturing';
      }
      if (path.includes('timeline')) return '/company?focus=company-timeline';
      if (path.includes('licenses')) return '/company?focus=company-licenses';
      if (path.includes('industry_position') || path.includes('portfolio') || path.includes('main_competitors')) {
        return '/company?focus=company-competition';
      }
      if (path.includes('phase') || path.includes('stage') || path.includes('verification')) {
        return '/company?focus=company-verification';
      }
      return '/company';
    }
    case 'product': {
      if (path.includes('formula')) return '/product?focus=product-formula';
      if (path.includes('quality')) return '/product?focus=product-quality';
      if (path.includes('stability') || path.includes('biopharmaceutics') || path.includes('pharmacology')) {
        return '/product?focus=product-stability';
      }
      if (path.includes('market') || path.includes('competitor') || path.includes('literature')) {
        return '/product?focus=product-market';
      }
      if (path.includes('stage3')) return '/product?focus=product-gaps';
      return '/product?focus=product-identity';
    }
    case 'process': {
      if (path.includes('nodes')) {
        return `/process?node=${encodeURIComponent(citation.recordId || '')}`;
      }
      if (path.includes('cross_cutting')) return '/process?focus=process-cross-cutting';
      return '/process';
    }
    case 'equipment': {
      if (path.includes('confirmed_equipment') || path.includes('reference_equipment')) {
        return `/equipment?focus=${encodeURIComponent(citation.recordId)}`;
      }
      if (path.includes('capacity') || path.includes('line_mapping')) {
        return '/equipment?focus=equipment-capacity';
      }
      return '/equipment?focus=equipment-facility';
    }
    case 'quality': {
      if (path.includes('element_matrix')) {
        return `/quality?element=${encodeURIComponent(citation.recordId)}`;
      }
      if (path.includes('risk_chain')) return '/quality?focus=quality-risk-chain';
      if (path.includes('inspection') || path.includes('negative_searches')) return '/quality?focus=quality-license';
      if (path.includes('current_license') || path.includes('c_line')) return '/quality?focus=quality-license';
      if (path.includes('regulations') || path.includes('new_regulation')) return '/quality?focus=quality-regulations';
      if (path.includes('product_quality_standards')) return '/quality?focus=quality-product-standards';
      if (path.includes('stage6')) return '/quality?focus=quality-visit';
      if (path.includes('stage5')) return '/quality?focus=quality-system';
      return '/quality?focus=quality-system';
    }
    case 'data': {
      if (path.includes('financial_trend') || path.includes('segment_')) return '/data?focus=data-financial';
      if (path.includes('products_2025') || path.includes('product_production')) return '/data?focus=data-production';
      if (path.includes('rd')) return '/data?focus=data-rd';
      if (path.includes('capacity')) return '/data?focus=data-capacity';
      return '/data?focus=data-industry';
    }
    case 'advantage': {
      if (path.includes('items') && citation.recordId) {
        return `/advantages?focus=${encodeURIComponent(citation.recordId)}`;
      }
      return '/advantages?focus=advantages-scoring';
    }
    case 'visit':
      return '/quality?focus=quality-visit';
    default:
      return null;
  }
}
