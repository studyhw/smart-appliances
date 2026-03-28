package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.model.Product;
import org.example.backend.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*")
public class ProductController {

    @Autowired
    private ProductRepository productRepository;

    @GetMapping
    public Result<List<Product>> getProducts(@RequestParam(required = false) Long categoryId) {
        if (categoryId != null) {
            return Result.success(productRepository.findByCategoryId(categoryId));
        }
        return Result.success(productRepository.findAll());
    }

    @GetMapping("/{id}")
    public Result<Product> getById(@PathVariable Long id) {
        Optional<Product> product = productRepository.findById(id);
        return product.map(Result::success).orElseGet(() -> Result.error(404, "Product not found"));
    }

    @GetMapping("/low-stock")
    public Result<List<Product>> getLowStockProducts(@RequestParam(defaultValue = "10") Integer threshold) {
        return Result.success(productRepository.findByStockLessThan(threshold));
    }

    @PostMapping
    public Result<Product> add(@RequestBody Product product) {
        return Result.success(productRepository.save(product));
    }

    @PutMapping("/{id}")
    public Result<Product> update(@PathVariable Long id, @RequestBody Product product) {
        product.setId(id);
        return Result.success(productRepository.save(product));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        productRepository.deleteById(id);
        return Result.success(null);
    }
}
