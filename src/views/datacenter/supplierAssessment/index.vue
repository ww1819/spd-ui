<template>
  <div class="app-container out-warehouse-query-page supplier-assessment-page">
    <el-tabs v-model="activeName" type="card" class="inventory-tabs-compact">
      <el-tab-pane label="供应商考核汇总表" name="summary" />
      <el-tab-pane label="扣分明细台账" name="deduction" />
      <el-tab-pane label="统计看板" name="dashboard" />
    </el-tabs>
    <AssessmentSummary v-if="activeName === 'summary'" />
    <DeductionLedger v-if="activeName === 'deduction'" />
    <StatsDashboard v-if="activeName === 'dashboard'" />
  </div>
</template>

<script>
import AssessmentSummary from "@/views/datacenter/supplierAssessment/components/AssessmentSummary.vue";
import DeductionLedger from "@/views/datacenter/supplierAssessment/components/DeductionLedger.vue";
import StatsDashboard from "@/views/datacenter/supplierAssessment/components/StatsDashboard.vue";

export default {
  name: "SupplierAssessment",
  components: { AssessmentSummary, DeductionLedger, StatsDashboard },
  data() {
    return {
      activeName: "summary"
    };
  },
  activated() {
    document.body.classList.add("inventory-query-fixed");
  },
  deactivated() {
    document.body.classList.remove("inventory-query-fixed");
  },
  mounted() {
    document.body.classList.add("inventory-query-fixed");
  },
  beforeDestroy() {
    document.body.classList.remove("inventory-query-fixed");
  }
};
</script>

<style>
/* 与库存查询一致：固定页面不滚动 */
body.inventory-query-fixed {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .main-container {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
</style>

<style scoped>
/* 顶部/左右/底部留白与库存查询一致 */
.app-container.out-warehouse-query-page {
  display: flex !important;
  flex-direction: column !important;
  padding-top: 4px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-bottom: 4px !important;
  height: calc(100vh - 92px) !important;
  max-height: calc(100vh - 92px) !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  min-height: 0 !important;
}
.inventory-tabs-compact {
  flex: 0 0 auto;
  margin-top: 0;
  margin-bottom: 0;
}
.inventory-tabs-compact >>> .el-tabs__header {
  margin: 0 0 4px !important;
}
.inventory-tabs-compact >>> .el-tabs__nav-wrap {
  margin-bottom: 0;
}
.inventory-tabs-compact >>> .el-tabs__item {
  font-size: 14px !important;
  font-weight: 700 !important;
}
.out-warehouse-query-page >>> .app-container.first-inventory-page,
.out-warehouse-query-page >>> .app-container.list-page {
  flex: 1 1 auto !important;
  height: auto !important;
  max-height: none !important;
  min-height: 0 !important;
}
</style>
