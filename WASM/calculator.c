static double calculation_result[9];

double *calculate(
  double count,
  double dough_weight,
  double hydration,
  double salt_percent,
  double preferment_flour,
  double preferment_hydration,
  double preferment_yeast_percent,
  double final_yeast_percent,
  int has_preferment
) {
  const double target_weight = count * dough_weight;
  const double flour_denominator =
    1.0 + hydration / 100.0 + salt_percent / 100.0 + final_yeast_percent / 100.0;
  const double flour = (
    target_weight - preferment_flour * (preferment_yeast_percent - final_yeast_percent) / 100.0
  ) / flour_denominator;
  const double water = flour * hydration / 100.0;
  const double salt = flour * salt_percent / 100.0;
  const double preferment_water = has_preferment
    ? preferment_flour * preferment_hydration / 100.0
    : 0.0;
  const double preferment_yeast = has_preferment
    ? preferment_flour * preferment_yeast_percent / 100.0
    : 0.0;
  const double final_mix_yeast = (flour - preferment_flour) * final_yeast_percent / 100.0;
  int error = 0;

  if (!(flour > 0.0)) {
    error = 1;
  } else if (has_preferment && preferment_flour > flour) {
    error = 2;
  } else if (has_preferment && preferment_water > water) {
    error = 3;
  }

  calculation_result[0] = target_weight;
  calculation_result[1] = flour;
  calculation_result[2] = water;
  calculation_result[3] = salt;
  calculation_result[4] = preferment_water;
  calculation_result[5] = preferment_yeast;
  calculation_result[6] = final_mix_yeast;
  calculation_result[7] = preferment_yeast + final_mix_yeast;
  calculation_result[8] = (double)error;
  return calculation_result;
}

int estimate_preferment_flour(
  double count,
  double dough_weight,
  double hydration,
  double salt_percent,
  double preferment_yeast_percent,
  double final_yeast_percent
) {
  const double denominator =
    1.0 + hydration / 100.0 + salt_percent / 100.0 + final_yeast_percent / 100.0 +
    0.2 * (preferment_yeast_percent - final_yeast_percent) / 100.0;
  const double flour = count * dough_weight / denominator;
  return (int)(flour * 0.2 + 0.5);
}
