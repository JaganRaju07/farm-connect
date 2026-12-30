'use client';

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChefHat, Clock3, ShoppingBasket } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { useCart } from '@/context/cartcontext';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/lib/api/products';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface RecipeIngredient {
  label: string;
  searchTerms: string[];
}

interface Recipe {
  title: string;
  description: string;
  prepTime: string;
  ingredients: RecipeIngredient[];
}

interface RecipeMatch {
  ingredient: RecipeIngredient;
  product?: Product;
}

const recipes: Recipe[] = [
  {
    title: 'Tomato & coriander chutney',
    description: 'A bright, quick chutney for dosas, rice, or a warm slice of toast.',
    prepTime: '15 min',
    ingredients: [
      { label: 'Tomatoes', searchTerms: ['tomato'] },
      { label: 'Coriander', searchTerms: ['coriander', 'cilantro'] },
      { label: 'Onions', searchTerms: ['onion'] },
      { label: 'Green chilli', searchTerms: ['green chilli', 'green chili'] },
    ],
  },
  {
    title: 'Mango & banana breakfast bowl',
    description: 'Sweet seasonal fruit with a drizzle of local honey.',
    prepTime: '10 min',
    ingredients: [
      { label: 'Mangoes', searchTerms: ['mango'] },
      { label: 'Bananas', searchTerms: ['banana'] },
      { label: 'Honey', searchTerms: ['honey'] },
    ],
  },
  {
    title: 'Greens & peas stir-fry',
    description: 'A simple, nourishing side with whatever greens are freshest.',
    prepTime: '20 min',
    ingredients: [
      { label: 'Spinach or leafy greens', searchTerms: ['spinach', 'palak', 'amaranth', 'greens'] },
      { label: 'Green peas', searchTerms: ['green pea', 'peas'] },
      { label: 'Carrots', searchTerms: ['carrot'] },
      { label: 'Onions', searchTerms: ['onion'] },
    ],
  },
];

function matchIngredients(recipe: Recipe, products: Product[]): RecipeMatch[] {
  return recipe.ingredients.map(ingredient => {
    const product = products.find(candidate => {
      if (candidate.stockAvailable <= 0) return false;

      const searchable = `${candidate.name} ${candidate.category}`.toLowerCase();
      return ingredient.searchTerms.some(term => searchable.includes(term));
    });

    return { ingredient, product };
  });
}

function RecipeCard({
  recipe,
  matches,
  onAddIngredients,
}: {
  recipe: Recipe;
  matches: RecipeMatch[];
  onAddIngredients: (products: Product[]) => void;
}) {
  const [imageSrc, setImageSrc] = useState(
    matches.find(match => match.product)?.product?.imageUrl || '/images/placeholder-product.jpg'
  );
  const availableProducts = matches.flatMap(match => match.product ? [match.product] : []);

  return (
    <article className="overflow-hidden rounded-3xl border border-[#e3e1d7] bg-white/75 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="relative h-48 overflow-hidden bg-[#d6d4c7]">
        <Image
          src={imageSrc}
          alt={`Fresh local ingredients for ${recipe.title}`}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
          onError={() => setImageSrc('/images/placeholder-product.jpg')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#142017]/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
          <span className="font-display text-2xl font-semibold tracking-tight">{recipe.title}</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {recipe.prepTime}
          </span>
        </div>
      </div>
      <div className="p-5">
        <p className="text-sm leading-6 text-[#687267] dark:text-[#bdc8bc]">{recipe.description}</p>
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#718a51] dark:text-[#b5ce8b]">
            Ingredients from nearby farms
          </h3>
          <ul className="mt-3 space-y-2">
            {matches.map(({ ingredient, product }) => (
              <li key={ingredient.label} className="flex items-center justify-between gap-3 text-sm">
                {product ? (
                  <Link
                    href={`/product/${product.id}`}
                    className="min-w-0 truncate font-medium text-[#35463a] underline-offset-4 hover:underline dark:text-[#e3e8df]"
                  >
                    {product.name}
                  </Link>
                ) : (
                  <span className="min-w-0 truncate text-[#858c81] dark:text-[#889287]">{ingredient.label}</span>
                )}
                <span className={`shrink-0 text-xs font-semibold ${product ? 'text-[#547543] dark:text-[#c3d89f]' : 'text-[#858c81] dark:text-[#889287]'}`}>
                  {product ? 'Available' : 'Not listed'}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={() => onAddIngredients(availableProducts)}
          disabled={availableProducts.length === 0}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1f4933] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#173a28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#d5e6bd] dark:text-[#1c3425] dark:hover:bg-[#c5dba4]"
        >
          <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
          Add one of each available ingredient
        </button>
      </div>
    </article>
  );
}

export default function HarvestRecipeSection() {
  const { latitude, longitude, loading: locationLoading } = useLocation();
  const { addToCart } = useCart();
  const { success } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (locationLoading) return;

    const controller = new AbortController();
    const fetchProducts = async () => {
      setLoading(true);
      setLoadError(false);

      try {
        const response = await axios.get<{ data?: Product[] | { products?: Product[] } }>(
          `${API}/products`,
          {
            signal: controller.signal,
            params: {
              ...(latitude != null && longitude != null
                ? { lat: latitude, lon: longitude, radius: 25 }
                : {}),
            },
          }
        );
        const payload = response.data?.data;
        const productList = Array.isArray(payload) ? payload : payload?.products;

        if (!Array.isArray(productList)) {
          throw new Error('The products response did not contain a product list.');
        }

        setProducts(productList);
      } catch (fetchError) {
        if (axios.isCancel(fetchError)) return;
        console.error('Failed to load produce for recipes:', fetchError);
        setProducts([]);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchProducts();
    return () => controller.abort();
  }, [latitude, longitude, locationLoading, retryCount]);

  const recipeMatches = useMemo(
    () => recipes.map(recipe => ({ recipe, matches: matchIngredients(recipe, products) })),
    [products]
  );

  const addIngredients = (availableProducts: Product[]) => {
    if (availableProducts.length === 0) return;

    availableProducts.forEach(product => addToCart(product, 1));
    success(`${availableProducts.length} recipe ingredient${availableProducts.length === 1 ? '' : 's'} added to your cart.`);
  };

  return (
    <section className="bg-[#efeee6] py-16 dark:bg-[#16221a] sm:py-20" aria-labelledby="harvest-recipes-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#718a51] dark:text-[#b5ce8b]">
              <ChefHat className="h-4 w-4" aria-hidden="true" />
              From harvest to table
            </p>
            <h2 id="harvest-recipes-title" className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Cook something local.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#687267] dark:text-[#bdc8bc]">
              Recipe ideas built around produce currently available from Farm Connect growers.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-[#385a3c] hover:gap-3 dark:text-[#c8dda7] sm:self-auto"
          >
            Explore the marketplace <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading || locationLoading ? (
          <div className="grid gap-5 md:grid-cols-3" role="status" aria-label="Loading recipes with local ingredients">
            {[0, 1, 2].map(item => (
              <div key={item} className="h-[510px] animate-pulse rounded-3xl bg-white/60 dark:bg-white/10" />
            ))}
          </div>
        ) : loadError ? (
          <div role="alert" className="rounded-3xl border border-[#e3e1d7] bg-white/60 p-6 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="font-semibold">We couldn&apos;t load ingredients for these recipes.</p>
            <button
              type="button"
              onClick={() => setRetryCount(count => count + 1)}
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#385a3c] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:text-[#c8dda7]"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {recipeMatches.map(({ recipe, matches }) => (
              <RecipeCard
                key={recipe.title}
                recipe={recipe}
                matches={matches}
                onAddIngredients={addIngredients}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
