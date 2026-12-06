<template>
  <div class="app-container out-warehouse-query-page">

    <el-tabs v-model="activeName" type="card" class="inventory-tabs-compact">
      <el-tab-pane label="出库按科室汇总报表" name="byDept"></el-tab-pane>
      <el-tab-pane label="出库按财务分类汇总报表" name="byFinance"></el-tab-pane>
      <el-tab-pane label="出库按库房分类汇总报表" name="byWarehouseCategory"></el-tab-pane>
      <el-tab-pane label="出库明细报表" name="detail"></el-tab-pane>
      <el-tab-pane label="科室领用排名" name="rank"></el-tab-pane>
    </el-tabs>
    <OutboundSummaryByDept v-if="activeName === 'byDept'"></OutboundSummaryByDept>
    <OutboundSummaryByFinance v-if="activeName === 'byFinance'"></OutboundSummaryByFinance>
    <OutboundSummaryByWarehouseCategory v-if="activeName === 'byWarehouseCategory'"></OutboundSummaryByWarehouseCategory>
    <OutboundDetailReport v-if="activeName === 'detail'"></OutboundDetailReport>
    <DeptConsumeRank v-if="activeName === 'rank'"></DeptConsumeRank>

  </div>
</template>

<script>
import OutboundSummaryByDept from "@/views/datacenter/hospitalOutbound/components/OutboundSummaryByDept.vue";
import OutboundSummaryByFinance from "@/views/datacenter/hospitalOutbound/components/OutboundSummaryByFinance.vue";
import OutboundSummaryByWarehouseCategory from "@/views/datacenter/hospitalOutbound/components/OutboundSummaryByWarehouseCategory.vue";
import OutboundDetailReport from "@/views/datacenter/hospitalOutbound/components/OutboundDetailReport.vue";
import DeptConsumeRank from "@/views/datacenter/hospitalOutbound/components/DeptConsumeRank.vue";

export default {
  name: "HospitalOutbound",
  components: {
    OutboundSummaryByDept,
    OutboundSummaryByFinance,
    OutboundSummaryByWarehouseCategory,
    OutboundDetailReport,
    DeptConsumeRank
  },
  data() {
    return {
      activeName: "byDept"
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
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
</style>

<style scoped>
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
