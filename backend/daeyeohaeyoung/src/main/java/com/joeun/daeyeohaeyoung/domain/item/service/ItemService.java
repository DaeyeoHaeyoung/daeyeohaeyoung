package com.joeun.daeyeohaeyoung.domain.item.service;


import com.joeun.daeyeohaeyoung.domain.file.exception.FileException;
import com.joeun.daeyeohaeyoung.domain.file.web.FileErrCode;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemCreateRequest;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemUpdateRequest;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import com.joeun.daeyeohaeyoung.domain.item.exception.ItemException;
import com.joeun.daeyeohaeyoung.domain.item.repository.CustomItemRepository;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.item.web.ItemErrCode;
import com.joeun.daeyeohaeyoung.domain.user.entity.ActionType;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserReliability;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserReliabilityRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemService {

    private final ItemRepository itemRepository;
    private final ImageStoragePort imageStorage;
    private final ApplicationEventPublisher publisher;
    private final CustomItemRepository customItemRepository;
    private final UserRepository userRepository;
    private final UserReliabilityRepository userReliabilityRepository;
    @Transactional
    public ItemResponse create(Long ownerId, ItemCreateRequest req) {
        validateAmounts(req.dailyRentAmount(), req.damageCompAmount(), req.lateFeeAmt());
        Item item = Item.builder()
                .ownerId(ownerId)
                .title(req.title())
                .name(req.name())
                .description(req.description())
                .dailyRentAmount(req.dailyRentAmount())
                .damageCompAmount(req.damageCompAmount())
                .lateFeeAmt(req.lateFeeAmt())
                .latitude(req.location().lat())
                .longitude(req.location().lng())
                .imageKey(req.imageKey())
                .status(ItemStatus.AVAILABLE)
                .maxRentalDays(req.maxRentalDays())
                .build();

        Item saved = itemRepository.save(item);
        OwnerView owner = loadOwnerView(ownerId);
        return ItemResponse.from(saved, null, owner.name(), owner.temp());
    }

    @Transactional(readOnly = true)
    public ItemResponse get(Long id, Long userId) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new ItemException(ItemErrCode.ITEM_NOT_FOUND, HttpStatus.NOT_FOUND));

        publisher.publishEvent(
                UserActionEvent.builder()
                        .itemId(item.getId())
                        .userId(userId)
                        .actionType(ActionType.CLICK)
                        .build()
        );
        OwnerView owner = loadOwnerView(item.getOwnerId());
        String key = item.getImageKey();
        if (key == null || key.isBlank()) {
            return ItemResponse.from(item, null, owner.name(), owner.temp());
        }

        try {
            String url = imageStorage.getDownloadPresignedUrl(key);
            return ItemResponse.from(item, url, owner.name(), owner.temp());
        } catch (FileException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> getItemList(Long userId, Long cursor, Integer size) {
        List<Item> items = customItemRepository.findItems(cursor, size != null ? size : 20);
        List<ItemResponse> responses = new ArrayList<>();

        for (Item item : items) {
            publisher.publishEvent(
                    UserActionEvent.builder()
                            .itemId(item.getId())
                            .userId(userId)
                            .actionType(ActionType.VIEW)
                            .build()
            );
            OwnerView owner = loadOwnerView(item.getOwnerId());

            String key = item.getImageKey();
            if (key == null || key.isBlank()) {
                responses.add(ItemResponse.from(item, null, owner.name(), owner.temp()));
                continue;
            }

            try {
                String url = imageStorage.getDownloadPresignedUrl(key);
                responses.add(ItemResponse.from(item, url, owner.name(), owner.temp()));
            } catch (FileException e) {
                throw e;
            } catch (RuntimeException e) {
                throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
            }
        }

        return responses;
    }

    @Transactional
    public ItemResponse update(Long id, Long ownerId, ItemUpdateRequest req) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new ItemException(ItemErrCode.ITEM_NOT_FOUND, HttpStatus.NOT_FOUND));
        ensureOwner(item, ownerId);

        // 부분 업데이트 값 검증 (들어온 값만 검증)
        if (req.dailyRentAmount() != null && req.dailyRentAmount() < 0) {
            throw new ItemException(ItemErrCode.INVALID_RENTAL_AMOUNT, HttpStatus.BAD_REQUEST);
        }
        if (req.damageCompAmount() != null && req.damageCompAmount() < 0) {
            throw new ItemException(ItemErrCode.INVALID_DAMAGE_COMP_AMOUNT, HttpStatus.BAD_REQUEST);
        }
        if (req.lateFeeAmt() != null && req.lateFeeAmt() < 0) {
            throw new ItemException(ItemErrCode.INVALID_LATE_FEE, HttpStatus.BAD_REQUEST);
        }

        Item updated = item.applyUpdate(
                req.title(), req.name(), req.description(),
                req.dailyRentAmount(), req.damageCompAmount(), req.lateFeeAmt(),
                req.imageKey(), req.status(),req.location().lat(), req.location().lng(),req.maxRentalDays()
        );

        return ItemResponse.from(itemRepository.save(updated));
    }

    @Transactional
    public void delete(Long id, Long ownerId) {
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new ItemException(ItemErrCode.ITEM_NOT_FOUND, HttpStatus.NOT_FOUND));

        ensureOwner(item, ownerId);

        // 이미 삭제 상태면 충돌
        if (item.getStatus() == ItemStatus.DELETED) {
            throw new ItemException(ItemErrCode.INVALID_ITEM_STATUS, HttpStatus.CONFLICT);
        }

        Item deleted = item.changeStatus(ItemStatus.DELETED);
        itemRepository.save(deleted);
    }


    private void ensureOwner(Item item, Long ownerId) {
        if (!item.getOwnerId().equals(ownerId)) {
            throw new ItemException(ItemErrCode.NOT_ITEM_OWNER, HttpStatus.FORBIDDEN);
        }
    }

    private void validateAmounts(Long daily, Long damage, Long late) {
        if (daily == null || daily < 0) {
            throw new ItemException(ItemErrCode.INVALID_RENTAL_AMOUNT, HttpStatus.BAD_REQUEST);
        }
        if (damage == null || damage < 0) {
            throw new ItemException(ItemErrCode.INVALID_DAMAGE_COMP_AMOUNT, HttpStatus.BAD_REQUEST);
        }
        if (late == null || late < 0) {
            throw new ItemException(ItemErrCode.INVALID_LATE_FEE, HttpStatus.BAD_REQUEST);
        }
    }

    public PresignResponse issueUploadUrl(Long userId, String filename) {
        return imageStorage.getUploadPresignedUrl(userId, filename);
    }

    private record OwnerView(String name, BigDecimal temp) {}

    private OwnerView loadOwnerView(Long ownerId) {
        var owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ItemException(ItemErrCode.ITEM_OWNER_NOT_FOUND, HttpStatus.NOT_FOUND));

        var temp = userReliabilityRepository.findByUser_Id(ownerId)
                .map(UserReliability::getReliabilityTemp)
                .orElse(new BigDecimal("36.5")); // 기본값

        return new OwnerView(owner.getName(), temp);
    }
}