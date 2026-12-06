import React, { useEffect, useState } from 'react';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { useT } from '@/shared/i18n';
import { parentApi } from '../api';
import type { ParentMenuMeal } from '../types';
import { useParentPortal } from '../context/ParentPortalContext';
import { FoodPreferencesModal } from '../components/FoodPreferencesModal';

export const ParentMenuPage: React.FC = () => {
  const { t } = useT();
  const { activeChild, refreshChildren } = useParentPortal();
  const [meals, setMeals] = useState<ParentMenuMeal[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPrefsModalOpen, setIsPrefsModalOpen] = useState(false);

  useEffect(() => {
    if (!activeChild?.id) return;
    setIsLoading(true);
    parentApi
      .getMenu(activeChild.id)
      .then(setMeals)
      .finally(() => setIsLoading(false));
  }, [activeChild?.id]);

  const checkAllergyMatch = (meal: ParentMenuMeal): string[] => {
    if (!activeChild?.allergies?.length) return [];
    const haystack = [
      meal.dishName,
      meal.description,
      ...meal.ingredients.map((i) => i.name),
    ]
      .join(' ')
      .toLowerCase();

    return activeChild.allergies.filter((a) => haystack.includes(a.toLowerCase().trim()));
  };

  const checkDislikedMatch = (meal: ParentMenuMeal): string[] => {
    if (!activeChild?.dislikedFoods?.length) return [];
    const haystack = [
      meal.dishName,
      meal.description,
      ...meal.ingredients.map((i) => i.name),
    ]
      .join(' ')
      .toLowerCase();

    return activeChild.dislikedFoods.filter((d) => haystack.includes(d.toLowerCase().trim()));
  };

  if (!activeChild) {
    return (
      <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <p className="text-muted" style={{ margin: 0 }}>{t('parent.noChildrenDesc')}</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Food Preferences Banner (Allergies + Disliked Foods) */}
      <div
        className="card"
        style={{
          padding: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
            🍽 {t('parent.foodPrefsBannerTitle')} ({activeChild.fullName})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12.5 }}>
            {activeChild.allergies.length > 0 ? (
              <Badge variant="danger">
                🚨 {t('parent.allergyAlert')} {activeChild.allergies.join(', ')}
              </Badge>
            ) : (
              <Badge variant="default">Allergiya kiritilmagan</Badge>
            )}
            {activeChild.dislikedFoods?.length > 0 ? (
              <Badge variant="warning">
                ⚠️ {t('parent.dislikedShortLabel')}: {activeChild.dislikedFoods.join(', ')}
              </Badge>
            ) : (
              <Badge variant="default">{t('parent.dislikedNone')}</Badge>
            )}
          </div>
          {activeChild.foodNote && (
            <div className="text-muted" style={{ fontSize: 12 }}>
              📝 {activeChild.foodNote}
            </div>
          )}
        </div>

        <Button type="button" variant="outline" size="sm" onClick={() => setIsPrefsModalOpen(true)}>
          ✏️ {t('parent.editFoodPrefsBtn')}
        </Button>
      </div>

      {isLoading ? (
        <div style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div className="text-muted">{t('common.loading')}</div>
        </div>
      ) : meals.length === 0 ? (
        <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <p className="text-muted" style={{ margin: 0 }}>{t('parent.menuEmpty')}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 18 }}>
          {meals.map((meal) => {
            const matchedAllergens = checkAllergyMatch(meal);
            const matchedDislikes = checkDislikedMatch(meal);
            return (
              <div
                key={meal.id}
                className="card"
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  borderColor:
                    matchedAllergens.length > 0
                      ? '#fca5a5'
                      : matchedDislikes.length > 0
                        ? '#fcd34d'
                        : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Badge variant="default" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
                    {meal.mealType}
                  </Badge>
                  {meal.time && (
                    <span className="text-muted tabular-nums" style={{ fontSize: 12 }}>
                      {meal.time}
                    </span>
                  )}
                </div>

                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {meal.dishName}
                  </h3>
                  {meal.description && (
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                      {meal.description}
                    </p>
                  )}
                </div>

                {matchedAllergens.length > 0 && (
                  <div className="alert-box alert-box-danger">
                    <span>
                      {t('parent.allergyMenuWarn')} ({matchedAllergens.join(', ')})
                    </span>
                  </div>
                )}

                {matchedDislikes.length > 0 && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      color: '#b45309',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    ⚠️ {t('parent.dislikedMenuWarn')} ({matchedDislikes.join(', ')})
                  </div>
                )}

                {meal.calories && (
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    <strong>{t('parent.calories')}:</strong> {meal.calories}
                  </div>
                )}

                {meal.ingredients.length > 0 && (
                  <div>
                    <span className="profile-info-label">{t('parent.ingredients')}</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {meal.ingredients.map((ing, idx) => (
                        <Badge key={idx} variant="default">
                          {ing.name} ({ing.amountPerChild} {ing.unit})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <FoodPreferencesModal
        isOpen={isPrefsModalOpen}
        onClose={() => setIsPrefsModalOpen(false)}
        child={activeChild}
        onSaved={refreshChildren}
      />
    </div>
  );
};

export default ParentMenuPage;
