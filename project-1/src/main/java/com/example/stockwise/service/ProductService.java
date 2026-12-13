package com.example.stockwise.service;

import com.example.stockwise.entity.Product;

import com.example.stockwise.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public Product createProduct(Product product) {
        return productRepository.save(product);
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found with id: " + id));
    }

    public Product updateProduct(Long id, Product updatedProduct) {
        Product existingProduct = getProductById(id);
        existingProduct.setName(updatedProduct.getName());
        existingProduct.setDescription(updatedProduct.getDescription());
        existingProduct.setQuantity(updatedProduct.getQuantity());
        existingProduct.setUnitPrice(updatedProduct.getUnitPrice());
        existingProduct.setCategoryName(updatedProduct.getCategoryName());
        existingProduct.setSupplierName(updatedProduct.getSupplierName());
        existingProduct.setReorderLevel(updatedProduct.getReorderLevel());
        return productRepository.save(existingProduct);
    }
    public void deleteProduct(Long id) {
        Product existingProduct = getProductById(id);
        productRepository.delete(existingProduct);
    }

    public List<Product> getLowStockProducts() {
        return productRepository.findLowStockProducts();
    }
}

