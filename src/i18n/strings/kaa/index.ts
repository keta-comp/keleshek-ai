/**
 * kaa katalogi — barcha qismlar shu yerda birlashadi.
 * Qayta yozildi: `node scripts/i18n-merge.mjs`. Tartib: asosiy UI yozmalari, so'ng kontent.
 */
import { kaa as part_core } from './core';
import { chrome as part_chrome } from './chrome';
import { engine as part_engine } from './engine';
import { chromeText as part_chrome_text } from './chrome-text';
import { kaa as part_account } from './account';
import { activation as part_activation } from './activation';
import { adminB as part_admin_b } from './admin-b';
import { adminData as part_admin_data } from './admin-data';
import { adminOwner as part_admin_owner } from './admin-owner';
import { adminSuper as part_admin_super } from './admin-super';
import { adminText as part_admin_text } from './admin-text';
import { adminUi as part_admin_ui } from './admin-ui';
import { admin as part_admin } from './admin';
import { appDownload as part_app_download } from './app-download';
import { assessmentContent_1 as part_assessment_content_1 } from './assessment-content-1';
import { assessmentContent_2 as part_assessment_content_2 } from './assessment-content-2';
import { assessmentContent_3 as part_assessment_content_3 } from './assessment-content-3';
import { authFlow as part_auth_flow } from './auth-flow';
import { careerContent_1 as part_career_content_1 } from './career-content-1';
import { careerContent_2 as part_career_content_2 } from './career-content-2';
import { careerContent_3 as part_career_content_3 } from './career-content-3';
import { careerContent_4 as part_career_content_4 } from './career-content-4';
import { careerContent_5 as part_career_content_5 } from './career-content-5';
import { careerEnums as part_career_enums } from './career-enums';
import { checkin as part_checkin } from './checkin';
import { cohort as part_cohort } from './cohort';
import { dashText as part_dash_text } from './dash-text';
import { dashboards as part_dashboards } from './dashboards';
import { detail as part_detail } from './detail';
import { directions as part_directions } from './directions';
import { feedback as part_feedback } from './feedback';
import { landingLive as part_landing_live } from './landing-live';
import { learnText as part_learn_text } from './learn-text';
import { learn as part_learn } from './learn';
import { leftovers as part_leftovers } from './leftovers';
import { legal as part_legal } from './legal';
import { lessonHelp as part_lesson_help } from './lesson-help';
import { marketText as part_market_text } from './market-text';
import { market as part_market } from './market';
import { marketplace as part_marketplace } from './marketplace';
import { mobile as part_mobile } from './mobile';
import { publicPages as part_public_pages } from './public-pages';
import { publicText as part_public_text } from './public-text';
import { roleDash as part_role_dash } from './role-dash';
import { roleDashboards as part_role_dashboards } from './role-dashboards';
import { seo as part_seo } from './seo';
import { serverErrors as part_server_errors } from './server-errors';
import { sharedUi as part_shared_ui } from './shared-ui';
import { studyRoadmap as part_study_roadmap } from './study-roadmap';
import { teacherGuide as part_teacher_guide } from './teacher-guide';
import { telegram as part_telegram } from './telegram';
import { testRoadmap as part_test_roadmap } from './test-roadmap';
import { video as part_video } from './video';

export const catalog: Record<string, string> = {
  ...part_core,
  ...part_chrome,
  ...part_engine,
  ...part_chrome_text,
  ...part_account,
  ...part_activation,
  ...part_admin_b,
  ...part_admin_data,
  ...part_admin_owner,
  ...part_admin_super,
  ...part_admin_text,
  ...part_admin_ui,
  ...part_admin,
  ...part_app_download,
  ...part_assessment_content_1,
  ...part_assessment_content_2,
  ...part_assessment_content_3,
  ...part_auth_flow,
  ...part_career_content_1,
  ...part_career_content_2,
  ...part_career_content_3,
  ...part_career_content_4,
  ...part_career_content_5,
  ...part_career_enums,
  ...part_checkin,
  ...part_cohort,
  ...part_dash_text,
  ...part_dashboards,
  ...part_detail,
  ...part_directions,
  ...part_feedback,
  ...part_landing_live,
  ...part_learn_text,
  ...part_learn,
  ...part_leftovers,
  ...part_legal,
  ...part_lesson_help,
  ...part_market_text,
  ...part_market,
  ...part_marketplace,
  ...part_mobile,
  ...part_public_pages,
  ...part_public_text,
  ...part_role_dash,
  ...part_role_dashboards,
  ...part_seo,
  ...part_server_errors,
  ...part_shared_ui,
  ...part_study_roadmap,
  ...part_teacher_guide,
  ...part_telegram,
  ...part_test_roadmap,
  ...part_video,
};
