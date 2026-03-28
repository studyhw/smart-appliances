package org.example.backend.controller;

import org.example.backend.common.Result;
import org.example.backend.dto.AddressRequest;
import org.example.backend.model.Address;
import org.example.backend.model.User;
import org.example.backend.repository.AddressRepository;
import org.example.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/addresses")
@CrossOrigin(origins = "*")
public class AddressController {

    @Autowired
    private AddressRepository addressRepository;
    @Autowired
    private UserRepository userRepository;

    private Long getInternalUserId(String userIdStr) {
        if (userIdStr == null) return null;
        try {
            return Long.parseLong(userIdStr);
        } catch (NumberFormatException e) {
            Optional<User> user = userRepository.findByUid(userIdStr);
            return user.map(User::getId).orElse(null);
        }
    }

    // 获取用户的地址列表
    @GetMapping
    public Result<List<Address>> getAddresses(@RequestParam String userId) {
        Long internalId = getInternalUserId(userId);
        if (internalId == null) return Result.error(404, "User not found");
        List<Address> addresses = addressRepository.findByUserId(internalId);
        return Result.success(addresses);
    }

    // 添加新地址
    @PostMapping
    @Transactional
    public Result<Address> addAddress(@RequestBody AddressRequest request) {
        Long internalUserId = getInternalUserId(request.getUserId());
        if (internalUserId == null) {
            return Result.error(400, "User ID is required");
        }

        Address address = new Address();
        address.setUserId(internalUserId);
        address.setRecipientName(request.getRecipientName());
        address.setPhoneNumber(request.getPhoneNumber());
        address.setProvince(request.getProvince());
        address.setCity(request.getCity());
        address.setDistrict(request.getDistrict());
        address.setDetailAddress(request.getDetailAddress());
        address.setDefault(request.isDefault());

        Address savedAddress = addressRepository.save(address);
        if (request.isDefault()) {
            addressRepository.setAllNonDefaultByUserId(internalUserId, savedAddress.getId());
        }
        return Result.success(savedAddress);
    }

    // 更新地址
    @PutMapping("/{id}")
    @Transactional
    public Result<Address> updateAddress(@PathVariable Long id, @RequestBody AddressRequest updatedAddress) {
        Address address = addressRepository.findById(id).orElse(null);
        if (address == null) {
            return Result.error(404, "地址不存在");
        }

        if (updatedAddress.getUserId() != null && !updatedAddress.getUserId().isBlank()) {
            Long internalUserId = getInternalUserId(updatedAddress.getUserId());
            if (internalUserId == null) {
                return Result.error(400, "User not found");
            }
            address.setUserId(internalUserId);
        }

        // 更新地址信息
        address.setRecipientName(updatedAddress.getRecipientName());
        address.setPhoneNumber(updatedAddress.getPhoneNumber());
        address.setProvince(updatedAddress.getProvince());
        address.setCity(updatedAddress.getCity());
        address.setDistrict(updatedAddress.getDistrict());
        address.setDetailAddress(updatedAddress.getDetailAddress());

        // 如果设置为默认地址，先将该用户的其他地址设为非默认
        if (updatedAddress.isDefault()) {
            address.setDefault(true);
            addressRepository.setAllNonDefaultByUserId(address.getUserId(), id);
        } else {
            address.setDefault(false);
        }

        Address savedAddress = addressRepository.save(address);
        return Result.success(savedAddress);
    }

    // 删除地址
    @DeleteMapping("/{id}")
    public Result<?> deleteAddress(@PathVariable Long id) {
        Address address = addressRepository.findById(id).orElse(null);
        if (address == null) {
            return Result.error(404, "地址不存在");
        }

        addressRepository.delete(address);
        return Result.success("地址删除成功");
    }

    // 设置默认地址
    @PutMapping("/{id}/default")
    @Transactional
    public Result<Address> setDefaultAddress(@PathVariable Long id) {
        Address address = addressRepository.findById(id).orElse(null);
        if (address == null) {
            return Result.error(404, "地址不存在");
        }

        // 将该用户的所有地址设为非默认
        addressRepository.setAllNonDefaultByUserId(address.getUserId(), id);

        // 将当前地址设为默认
        address.setDefault(true);
        Address savedAddress = addressRepository.save(address);
        return Result.success(savedAddress);
    }
}