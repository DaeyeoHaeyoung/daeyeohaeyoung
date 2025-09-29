package com.joeun.daeyeohaeyoung.domain.item.repository;

import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponse;
import com.joeun.daeyeohaeyoung.domain.item.dto.ItemResponseByDistance;
import com.joeun.daeyeohaeyoung.domain.item.dto.Location;
import com.joeun.daeyeohaeyoung.domain.item.entity.Item;
import com.joeun.daeyeohaeyoung.domain.user.entity.QUser;
import com.joeun.daeyeohaeyoung.domain.user.entity.QUserReliability;
import com.querydsl.core.types.Projections;
import com.querydsl.core.types.dsl.Expressions;
import com.querydsl.core.types.dsl.NumberExpression;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

import static com.joeun.daeyeohaeyoung.domain.item.entity.QItem.item;

@Repository
@RequiredArgsConstructor
public class CustomItemRepositoryImpl implements CustomItemRepository {

    private final JPAQueryFactory queryFactory;

    public List<Item> findItems(Long cursorId, int size) {
        return queryFactory.selectFrom(item)
                .where(cursorId != null ? item.id.lt(cursorId) : null)
                .orderBy(item.id.desc())
                .limit(size)
                .fetch();
    }

    @Override
    public List<ItemResponseByDistance> findNearbyWithDistance(
            double lat, double lng, double radiusMeters, Long cursorId, int size
    ) {
        // location 컬럼
        var locationPath = Expressions.path(Object.class, item, "location");

        String pointWkt = String.format("POINT(%f %f)", lat, lng);

        NumberExpression<Double> distance = Expressions.numberTemplate(
                Double.class,
                "ST_Distance_Sphere({0}, ST_GeomFromText({1}, 4326))",
                locationPath,
                Expressions.constant(pointWkt)
        );

        // 위도/경도 추출
        NumberExpression<Double> latExpr = Expressions.numberTemplate(Double.class, "ST_Y({0})", locationPath);
        NumberExpression<Double> lngExpr = Expressions.numberTemplate(Double.class, "ST_X({0})", locationPath);

        // 날짜 포맷
        var createdAtStr = Expressions.stringTemplate(
                "DATE_FORMAT({0}, {1})", item.createdAt, Expressions.constant("%Y-%m-%dT%H:%i:%s"));
        var updatedAtStr = Expressions.stringTemplate(
                "DATE_FORMAT({0}, {1})", item.updatedAt, Expressions.constant("%Y-%m-%dT%H:%i:%s"));

        // 유저 정보 조인
        QUser owner = QUser.user;
        QUserReliability rel = QUserReliability.userReliability;

        // 신뢰도 없으면 기본값 36.5
        var reliabilityTempExpr = Expressions.numberTemplate(
                java.math.BigDecimal.class,
                "COALESCE({0}, {1})",
                rel.reliabilityTemp,
                Expressions.constant(new java.math.BigDecimal("36.5"))
        );

        // QueryDSL 쿼리 실행
        return queryFactory
                .select(Projections.constructor(
                        ItemResponseByDistance.class,
                        item.id,
                        item.ownerId,
                        item.title,
                        item.name,
                        item.description,
                        item.dailyRentAmount,
                        item.damageCompAmount,
                        item.lateFeeAmt,
                        item.imageKey,
                        Expressions.nullExpression(String.class),
                        item.status,
                        item.maxRentalDays,
                        Projections.constructor(Location.class, latExpr, lngExpr),
                        distance,
                        createdAtStr,
                        updatedAtStr,
                        owner.name,
                        reliabilityTempExpr,
                        owner.profileImage
                ))
                .from(item)
                .leftJoin(owner).on(owner.id.eq(item.ownerId))
                .leftJoin(rel).on(rel.user.eq(owner))
                .where(
                        (cursorId != null ? item.id.lt(cursorId) : null),
                        distance.loe(radiusMeters) // 반경 조건
                )
                .orderBy(distance.asc(), item.id.desc())
                .limit(size)
                .fetch();
    }


}
