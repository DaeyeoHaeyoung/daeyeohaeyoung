package com.joeun.daeyeohaeyoung.domain.item.service;


import com.joeun.daeyeohaeyoung.domain.file.exception.FileException;
import com.joeun.daeyeohaeyoung.domain.file.web.FileErrCode;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemCreateAppEvent;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemCreateRequest;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponseByDistance;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemUpdateRequest;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import com.joeun.daeyeohaeyoung.domain.item.exception.ItemException;
import com.joeun.daeyeohaeyoung.domain.item.repository.CustomItemRepository;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.item.web.ItemErrCode;
import com.joeun.daeyeohaeyoung.domain.recommend.service.RecommendService;
import com.joeun.daeyeohaeyoung.domain.user.dto.response.UserResponse;
import com.joeun.daeyeohaeyoung.domain.user.entity.ActionType;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserReliability;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserReliabilityRepository;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import com.joeun.daeyeohaeyoung.domain.user.service.UserService;
import com.joeun.daeyeohaeyoung.global.common.PresignResponse;
import com.joeun.daeyeohaeyoung.global.common.event.UserActionEvent;
import com.joeun.daeyeohaeyoung.global.storage.ImageStoragePort;
import lombok.RequiredArgsConstructor;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemService {

    private static final double DEFAULT_DISTANCE_METERS = 5000; // 5km
    private final ItemRepository itemRepository;
    private final ImageStoragePort imageStorage;
    private final ApplicationEventPublisher publisher;
    private final CustomItemRepository customItemRepository;
    private final UserRepository userRepository;
    private final UserReliabilityRepository userReliabilityRepository;
    private final UserService userService;
    private final RecommendService recommendService;

    private static final GeometryFactory geometryFactory = new GeometryFactory(new PrecisionModel(), 4326);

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
                .location(createPoint(req.location().lat(), req.location().lng()))
                .imageKey(req.imageKey())
                .status(ItemStatus.AVAILABLE)
                .maxRentalDays(req.maxRentalDays())
                .build();

        Item saved = itemRepository.save(item);
        OwnerView owner = loadOwnerView(ownerId);

        publisher.publishEvent(
                ItemCreateAppEvent.builder()
                        .id(saved.getId())
                        .ownerId(saved.getOwnerId())
                        .title(saved.getTitle())
                        .name(saved.getName())
                        .description(saved.getDescription())
                        .dailyRentAmount(saved.getDailyRentAmount())
                        .damageCompAmount(saved.getDamageCompAmount())
                        .lateFeeAmt(saved.getLateFeeAmt())
                        .imageKey(saved.getImageKey())
                        .latitude(saved.getLocation().getX())
                        .longitude(saved.getLocation().getY())
                        .itemStatus(saved.getStatus())
                        .createdAt(saved.getCreatedAt())
                        .updatedAt(saved.getUpdatedAt())
                        .maxRentalDays(saved.getMaxRentalDays())
                        .build()
        );

        return buildItemResponse(saved, owner);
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
        return buildItemResponse(item, owner);
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> getItemList(Long userId, Long cursor, Integer size) {
        List<Item> items = customItemRepository.findItems(cursor, size != null ? size : 20);
        List<ItemResponse> responses = new ArrayList<>();

        for (Item item : items) {
            if (item.getStatus() == ItemStatus.AVAILABLE || item.getStatus() == ItemStatus.RENTED) {
                publisher.publishEvent(
                        UserActionEvent.builder()
                                .itemId(item.getId())
                                .userId(userId)
                                .actionType(ActionType.VIEW)
                                .build()
                );
                OwnerView owner = loadOwnerView(item.getOwnerId());
                responses.add(buildItemResponse(item, owner));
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

    public List<ItemResponseByDistance> getItemListByCoordinate(Long id, Double lat, Double lng, Long cursorId, int size) {
        List<ItemResponseByDistance> queryResult = customItemRepository.findNearbyWithDistance(lat, lng, DEFAULT_DISTANCE_METERS, cursorId, size);
        List<ItemResponseByDistance> responses = new ArrayList<>();
        for (ItemResponseByDistance item : queryResult) {
            if (item.status() == ItemStatus.AVAILABLE || item.status() == ItemStatus.RENTED) {
                publisher.publishEvent(
                        UserActionEvent.builder()
                                .itemId(item.id())
                                .userId(id)
                                .actionType(ActionType.VIEW)
                                .build()
                );
                OwnerView owner = loadOwnerView(item.ownerId());
                String itemImageUrl = null;
                String ownerProfileImageUrl = null;

                String itemKey = item.imageKey();
                if (itemKey != null && !itemKey.isBlank()) {
                    try {
                        itemImageUrl = imageStorage.getDownloadPresignedUrl(itemKey);
                    } catch (FileException e) {
                        throw e;
                    } catch (RuntimeException e) {
                        throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
                    }
                }

                if (owner.profileImage() != null && !owner.profileImage().isBlank()) {
                    try {
                        ownerProfileImageUrl = imageStorage.getDownloadPresignedUrl(owner.profileImage());
                    } catch (FileException e) {
                        throw e;
                    } catch (RuntimeException e) {
                        throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
                    }
                }

                responses.add(ItemResponseByDistance.builder()
                        .id(item.id())
                        .ownerId(item.ownerId())
                        .title(item.title())
                        .name(item.name())
                        .description(item.description())
                        .dailyRentAmount(item.dailyRentAmount())
                        .damageCompAmount(item.damageCompAmount())
                        .lateFeeAmt(item.lateFeeAmt())
                        .imageKey(item.imageKey())
                        .imageUrl(itemImageUrl)
                        .status(item.status())
                        .maxRentalDays(item.maxRentalDays())
                        .location(item.location())
                        .distance(item.distance())
                        .createdAt(item.createdAt())
                        .updatedAt(item.updatedAt())
                        .ownerName(owner.name())
                        .ownerReliabilityTemp(owner.temp())
                        .ownerProfileImageUrl(ownerProfileImageUrl)
                        .build()
                );
            }
        }

        return responses;
    }

    public List<ItemResponse> getRecommendItems(Long id, Long cursorId, int size) {
        int offset = cursorId == null ? 0 : Math.max(0, cursorId.intValue());
        int need   = offset + size;

        List<Long> rankedIds;
        try {
            rankedIds = recommendService.recommendForUser(id, need);
        } catch (IOException e) {
            return List.of();
        }
        if (rankedIds.isEmpty() || offset >= rankedIds.size()) {
            return List.of();
        }

        int toIndex = Math.min(offset + size, rankedIds.size());
        List<Long> pageIds = rankedIds.subList(offset, toIndex);
        if (pageIds.isEmpty()) {
            return List.of();
        }

        // ★ 순서 보존용 CSV
        String orderCsv = pageIds.stream()
                .map(String::valueOf)
                .collect(java.util.stream.Collectors.joining(","));

        // ★ 변경점: 새 repository 메서드 호출
        List<Item> items = itemRepository.findAllInOrder(pageIds, orderCsv);

        return items.stream()
                .map(ItemResponse::from)
                .toList();
    }

    private record OwnerView(String name, BigDecimal temp, String profileImage) {}

    private OwnerView loadOwnerView(Long ownerId) {
        // 프로필: UserService 통해 조회
        UserResponse profile = userService.getUserProfile(ownerId);

        // 신뢰온도는 기존처럼 리포지토리에서
        var temp = userReliabilityRepository.findByUser_Id(ownerId)
                .map(UserReliability::getReliabilityTemp)
                .orElse(new BigDecimal("36.5"));
        return new OwnerView(profile.name(), temp, profile.profileImage());
    }
    private ItemResponse buildItemResponse(Item item, OwnerView owner) {
        String itemImageUrl = null;
        String ownerProfileImageUrl = null;

        // 아이템 이미지 Presign
        String itemKey = item.getImageKey();
        if (itemKey != null && !itemKey.isBlank()) {
            try {
                itemImageUrl = imageStorage.getDownloadPresignedUrl(itemKey);
            } catch (FileException e) {
                throw e;
            } catch (RuntimeException e) {
                throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
            }
        }

        // 프로필 이미지 Presign
        if (owner.profileImage() != null && !owner.profileImage().isBlank()) {
            try {
                ownerProfileImageUrl = imageStorage.getDownloadPresignedUrl(owner.profileImage());
            } catch (FileException e) {
                throw e;
            } catch (RuntimeException e) {
                throw new FileException(FileErrCode.PRESIGN_GENERATION_FAILED, e.getMessage(), e);
            }
        }

        // ItemResponse.from(...) 시그니처에 맞게 전달
        return ItemResponse.from(
                item,
                itemImageUrl,
                owner.name(),
                owner.temp(),
                ownerProfileImageUrl
        );
    }

    public Point createPoint(double lat, double lng) {
        return geometryFactory.createPoint(new Coordinate(lng, lat)); // x=lng, y=lat
    }
}