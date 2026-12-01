
function ProductDetails({ product, onClose }) {

  const discountedPrice = (
    product.price -
    (product.price * product.discountPercentage) / 100
  ).toFixed(2);

  return (
    <div className="modal-overlay" onClick={onClose}>

      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >

        <button className="close-btn" onClick={onClose}>
          ✕
        </button>

        <img
          src={product.thumbnail}
          alt={product.title}
        />

        <h2>{product.title}</h2>

        <p>{product.description}</p>

        <p>
          <strong>Category:</strong> {product.category}
        </p>

        <p>
          <strong>Brand:</strong> {product.brand || "N/A"}
        </p>

        <p>
          <strong>Rating:</strong> ⭐ {product.rating}
        </p>

        <p>
          <strong>Stock:</strong> {product.stock}
        </p>

        <p>
          <strong>Original Price:</strong>{" "}
          <del>${product.price.toFixed(2)}</del>
        </p>

        <h3 className="new-price">
          Discounted Price: ${discountedPrice}
        </h3>

        {product.stock < 10 && (
          <p className="stock">
            Only {product.stock} left!
          </p>
        )}

      </div>

    </div>
  );
}

export default ProductDetails;
