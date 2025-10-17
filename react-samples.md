
## This document reviews each sample, identifies potential issues, explains why they matter, and provides clean, production-ready fixes with TypeScript typings.

---

## Sample 1
```tsx
import ShoppingList from "./ShoppingList";
function App() {
  const [items, setItems] = React.useState([]);
  return <div>{items.length && <ShoppingList items={items} />}</div>;
}
```

### Issues
1) `items.length && <Component />` renders `0` when empty (because `0 && ... => 0`) — stray text node in DOM.  
2) State is inferred as `any[]`; missing TypeScript types.  
3) Minor: conditional rendering should be explicitly boolean for readability.

### Fix
- Use an explicit boolean guard or `!!items.length`.
- Type state precisely.

```tsx
import ShoppingList from "./ShoppingList";

type Item = { id: string; name: string };

function App() {
  const [items, setItems] = React.useState<Item[]>([]);
  return <div>{items.length > 0 ? <ShoppingList items={items} /> : null}</div>;
  // or: {!!items.length && <ShoppingList items={items} />}
}
```

**Why it matters:** Avoids unexpected "0" in UI, improves type safety and maintainability.

---

## Sample 2
```tsx
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      setLoading(true);
      try {
        const userData = await fetchUser(userId);
        setUser(userData);
      } catch (error) {
        console.error('Failed to fetch user:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1>{user?.name}</h1>
      <p>{user?.email}</p>
    </div>
  );
}
```

### Issues
1) No **error** or **empty** state (UI silently shows blank fields on failure).  
2) Potential **race condition** / **setState after unmount** if `userId` changes quickly or component unmounts.  
3) Missing TypeScript types.

### Fix
- Track `error` and guard async with `AbortController` (or use a flag).  
- Provide clear error/empty states.  
- Add types.

```tsx
type User = { name: string; email: string };
type Props = { userId: string };

async function fetchUser(id: string, init?: RequestInit): Promise<User> {
  // placeholder impl
  const res = await fetch(`/api/users/${id}`, init);
  if (!res.ok) throw new Error("Network error");
  return res.json();
}

function UserProfile({ userId }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchUser(userId, { signal: ac.signal });
        setUser(data);
      } catch (err) {
        if ((err as any)?.name !== "AbortError") {
          setError(err);
          setUser(null);
        }
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    })();
    return () => ac.abort();
  }, [userId]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Failed to load user.</div>;
  if (!user) return <div>User not found.</div>;

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

**Why it matters:** Prevents memory leaks/state warnings, improves UX under failures and rapid prop changes.

---

## Sample 3
```tsx
function App() {
  const [items, setItems] = React.useState(["Item 1", "Item 2"]);
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
```

### Issues
- Using `index` as a `key` breaks React reconciliation on insert/reorder/delete, causing UI glitches (wrong item persists, lost focus/animation).

### Fix
- Use stable unique keys from data. If only strings are available, construct items with IDs when inserting.

```tsx
type Item = { id: string; label: string };

function App() {
  const [items] = React.useState<Item[]>([
    { id: "1", label: "Item 1" },
    { id: "2", label: "Item 2" },
  ]);
  return (
    <ul>
      {items.map((it) => (
        <li key={it.id}>{it.label}</li>
      ))}
    </ul>
  );
}
```

**Why it matters:** Preserves component identity, state, and proper DOM updates.

---

## Sample 4
```tsx
function ProductList({ products }) {
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [filters, setFilters] = useState({ category: 'all', minPrice: 0 });

  useEffect(() => {
    const filtered = products
      .filter((product) => {
        return (
          filters.category === "all" ||
          product.category === filters.category
        );
      })
      .filter((product) => product.price >= filters.minPrice);
    setFilteredProducts(filtered);
  }, [products, filters, filteredProducts]);

  const handleFilterChange = (newFilters) => {
    setFilters({ ...filters, ...newFilters });
  };

  return (
    <div>
      <button onClick={() => handleFilterChange({ category: 'electronics' })}>
        Electronics
      </button>
      <div>
        {filteredProducts.map(product => (
          <div key={product.id}>{product.name}</div>
        ))}
      </div>
    </div>
  );
}
```

### Issues
1) **Infinite loop risk**: `filteredProducts` is in the dependency array, but you set it inside the effect → re-run forever.  
2) `filteredProducts` is **derived state**; keeping it in state is optional and can be replaced with memoization.  
3) `setFilters({ ...filters, ...newFilters })` uses a stale closure if multiple updates fire quickly.

### Fix A — Prefer `useMemo` (no state for derived data)
```tsx
type Product = { id: string; name: string; price: number; category: string };
type Props = { products: Product[] };

function ProductList({ products }: Props) {
  const [filters, setFilters] = useState({ category: "all", minPrice: 0 });

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => filters.category === "all" || p.category === filters.category)
      .filter((p) => p.price >= filters.minPrice);
  }, [products, filters]);

  const handleFilterChange = (patch: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div>
      <button onClick={() => handleFilterChange({ category: "electronics" })}>
        Electronics
      </button>
      <div>
        {filteredProducts.map((p) => (
          <div key={p.id}>{p.name}</div>
        ))}
      </div>
    </div>
  );
}
```

### Fix B — If keeping state, fix deps and updates
```tsx
useEffect(() => {
  const filtered = products
    .filter((p) => filters.category === "all" || p.category === filters.category)
    .filter((p) => p.price >= filters.minPrice);
  setFilteredProducts(filtered);
}, [products, filters]); // remove filteredProducts

const handleFilterChange = (patch) => {
  setFilters((prev) => ({ ...prev, ...patch }));
};
```

**Why it matters:** Prevents render loops, ensures consistent results under rapid consecutive updates, and clarifies data flow.

---

## Sample 5
```tsx
function Counter() {
  const [count, setCount] = useState(0);

  const increment = () => {
    setCount(count + 1);
    setCount(count + 1);
  };

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={increment}>+2</button>
    </div>
  );
}
```

### Issues
- React batches state updates; both calls capture the same `count` value (stale closure), resulting in `+1` not `+2`.

### Fix
- Use the **functional updater** to ensure each call receives the latest state.

```tsx
function Counter() {
  const [count, setCount] = useState(0);

  const increment = () => {
    // Either one call:
    setCount((c) => c + 2);
    // Or two calls, both correct:
    // setCount((c) => c + 1);
    // setCount((c) => c + 1);
  };

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={increment}>+2</button>
    </div>
  );
}
```

**Why it matters:** Prevents subtle bugs due to batched updates; matches React’s recommended pattern for updates based on previous state.

