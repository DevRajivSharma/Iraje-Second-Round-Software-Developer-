
function ProductCard({ product, onClick }) {

  const discountedPrice = (
    product.price -
    (product.price * product.discountPercentage) / 100
  ).toFixed(2);

  return (
    <div className="product-card" onClick={onClick}>

      <img
        src={product.thumbnail}
        alt={product.title}
      />

      <div className="product-info">

        <h3>{product.title}</h3>

        <div className="price">
          <span className="old-price">
            ${product.price.toFixed(2)}
          </span>

          <span className="new-price">
            ${discountedPrice}
          </span>
        </div>

        <p className="rating">
          ⭐ {product.rating}
        </p>

        {product.stock < 10 && (
          <p className="stock">
            Only {product.stock} left!
          </p>
        )}

      </div>

    </div>
  );
}

export default ProductCard;
