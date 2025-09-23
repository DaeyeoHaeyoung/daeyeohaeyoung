package com.joeun.daeyeohaeyoung.domain.rental.service;

import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.item.entity.ItemStatus;
import com.joeun.daeyeohaeyoung.domain.item.repository.ItemRepository;
import com.joeun.daeyeohaeyoung.domain.rental.dto.*;
import com.joeun.daeyeohaeyoung.domain.rental.entity.Rental;
import com.joeun.daeyeohaeyoung.domain.rental.entity.RentalStatus;
import com.joeun.daeyeohaeyoung.domain.rental.repository.RentalRepository;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RentalQueryService {
    private final RentalRepository rentalRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    /** [판매자] 판매 가능 + 판매중(대여 ACTIVE) 묶음 응답 */
    public SellerInventoryResponse getSellerInventory(Long sellerId) {
        // AVAILABLE 아이템
        var available = itemRepository.findByOwnerIdAndStatus(sellerId, ItemStatus.AVAILABLE)
                .stream().map(this::toItemBrief).toList();

        // ACTIVE 대여(내 아이템이 현재 대여 중) + 대여자 이름
        var activeRentals = rentalRepository.findBySellerIdAndStatus(sellerId, RentalStatus.ACTIVE);
        var active = mapSellerActiveCards(activeRentals);

        return new SellerInventoryResponse(available, active);
    }

    /** [대여자] 대여중 + 대여끝 묶음 응답 */
    public RenterRentalResponse getRenterRentals(Long renterId) {
        // 대여중
        var ongoingRentals = rentalRepository.findByRenterIdAndStatusIn(
                renterId, List.of(RentalStatus.ACTIVE));
        var ongoing = mapToItemWithDates(ongoingRentals);

        // 대여끝(반납/취소/만료)
        var endedRentals = rentalRepository.findByRenterIdAndStatusIn(
                renterId, List.of(RentalStatus.RETURNED, RentalStatus.CANCELED, RentalStatus.EXPIRED));
        var ended = mapToItemWithDates(endedRentals);

        return new RenterRentalResponse(ongoing, ended);
    }


    private ItemBriefDto toItemBrief(Item item) {
        return new ItemBriefDto(
                item.getId(),
                item.getTitle(),
                item.getName(),
                item.getImageKey(),
                item.getDailyRentAmount(),
                item.getDamageCompAmount(),
                item.getLateFeeAmt()
        );
    }

    private List<ItemWithRentalDatesDto> mapToItemWithDates(List<Rental> rentals) {
        Map<Long, Item> itemMap = fetchItemMap(rentals);

        return rentals.stream().map(r -> {
            Item item = itemMap.get(r.getItemId());
            return new ItemWithRentalDatesDto(
                    item.getId(),
                    item.getTitle(),
                    item.getName(),
                    item.getImageKey(),
                    item.getDailyRentAmount(),
                    item.getDamageCompAmount(),
                    item.getLateFeeAmt(),
                    r.getStartAt(),
                    r.getDueAt() // 규격: 반납(예정)일 그대로 dueAt
            );
        }).toList();
    }

    private List<SellerActiveItemDto> mapSellerActiveCards(List<Rental> rentals) {
        Map<Long, Item> itemMap = fetchItemMap(rentals);

        // renterId -> name
        Set<Long> renterIds = rentals.stream()
                .map(Rental::getRenterId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, String> renterNameMap = userRepository.findAllById(renterIds).stream()
                .collect(Collectors.toMap(User::getId, User::getName));

        return rentals.stream().map(r -> {
            Item item = itemMap.get(r.getItemId());
            String renterName = r.getRenterId() == null ? null : renterNameMap.get(r.getRenterId());
            return new SellerActiveItemDto(
                    item.getId(),
                    item.getTitle(),
                    item.getName(),
                    item.getImageKey(),
                    item.getDailyRentAmount(),
                    item.getDamageCompAmount(),
                    item.getLateFeeAmt(),
                    r.getStartAt(),
                    r.getDueAt(),
                    renterName
            );
        }).toList();
    }

    private Map<Long, Item> fetchItemMap(List<Rental> rentals) {
        var itemIds = rentals.stream().map(Rental::getItemId).collect(Collectors.toSet());
        return itemRepository.findAllById(itemIds).stream()
                .collect(Collectors.toMap(Item::getId, it -> it));
    }
}