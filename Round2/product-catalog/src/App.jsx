
import { useEffect, useState } from "react";
import ProductCard from "./components/ProductCard";
import ProductDetails from "./components/ProductDetails";

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedProduct, setSelectedProduct] = useState(null);

  const limit = 10;

  // Fetch categories
  useEffect(() => {
    fetch("https://dummyjson.com/products/category-list")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load categories");
        return res.json();
      })
      .then((data) => setCategories(data))
      .catch(() => setError("Unable to load categories."));
  }, []);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        let url = "";

        if (search.trim()) {
          url = `https://dummyjson.com/products/search?q=${encodeURIComponent(search.trim())}&limit=${limit}&skip=${page * limit}`;
        } else if (category) {
          url = `https://dummyjson.com/products/category/${encodeURIComponent(category)}?limit=${limit}&skip=${page * limit}`;
        } else {
          url = `https://dummyjson.com/products?limit=${limit}&skip=${page * limit}`;
        }

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Something went wrong");
        }

        const data = await response.json();

        setProducts(data.products);
        setTotal(data.total);
      } catch (err) {
        setError("Unable to load products. Please try again.");
        setProducts([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [search, category, page]);

  // Search handler
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
  };

  // Category handler
  const handleCategory = (e) => {
    setCategory(e.target.value);
    setPage(0);
    setSearch("");
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="container">

      <header className="header">
        <h1>Product Store</h1>
        <p>Find your favorite products</p>
      </header>

      {/* Search and Category */}
      <div className="filters">

        <form onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />

          <button type="submit">Search</button>
        </form>

        <select
          value={category}
          onChange={handleCategory}
        >
          <option value="">All Categories</option>

          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

      </div>

      {/* Product List */}
      {loading ? (
        <h2 className="message">Loading...</h2>
      ) : error ? (
        <h2 className="error">{error}</h2>
      ) : products.length === 0 ? (
        <h2 className="message">No products found</h2>
      ) : (

        <div className="product-grid">

          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onClick={() => setSelectedProduct(product)}
            />
          ))}

        </div>
      )}

      {/* Pagination */}
      {!loading && !error && total > 0 && (
        <div className="pagination">

          <button
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>

          <span>
            Page {page + 1} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages - 1}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>

        </div>
      )}

      {/* Product Details Popup */}
      {selectedProduct && (
        <ProductDetails
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

    </div>
  );
}

export default App;
