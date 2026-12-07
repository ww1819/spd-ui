<template>
  <div class="app-container list-page first-inventory-page sa-dashboard">
    <div class="form-fields-container list-query-panel dash-toolbar">
      <el-form :model="queryParams" size="small" :inline="true" class="query-form">
        <div class="query-row-first-inner">
          <el-select v-model="queryParams.period" placeholder="考核周期" class="sa-query-select">
            <el-option label="2026Q4" value="2026Q4" />
            <el-option label="2026Q3" value="2026Q3" />
          </el-select>
          <div class="query-actions">
            <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="noop">刷新</el-button>
          </div>
        </div>
      </el-form>
    </div>

    <div class="dash-grid">
      <div class="dash-card">
        <div class="dash-card-title">一、等级分布明细表</div>
        <el-table class="inv-detail-main-table" :data="gradeDistList" border stripe size="small" height="220">
          <el-table-column label="等级" prop="grade" align="center" header-align="center" />
          <el-table-column label="供应商数量" prop="supplierCount" align="center" header-align="center" />
          <el-table-column label="占比" prop="ratio" align="center" header-align="center" />
          <el-table-column label="平均分" prop="avgScore" align="center" header-align="center" />
        </el-table>
      </div>

      <div class="dash-card">
        <div class="dash-card-title">二、供应商类型 × 等级（{{ queryParams.period }}）</div>
        <el-table class="inv-detail-main-table" :data="typeGradeList" border stripe size="small" height="220">
          <el-table-column label="供应商类型" prop="supplierType" align="center" header-align="center" min-width="110" />
          <el-table-column label="A" prop="aCount" align="center" header-align="center" />
          <el-table-column label="B" prop="bCount" align="center" header-align="center" />
          <el-table-column label="C" prop="cCount" align="center" header-align="center" />
          <el-table-column label="D" prop="dCount" align="center" header-align="center" />
        </el-table>
      </div>

      <div class="dash-card">
        <div class="dash-card-title">三、预警与闭环情况（{{ queryParams.period }}）</div>
        <el-table class="inv-detail-main-table" :data="warnList" border stripe size="small" height="220">
          <el-table-column label="红色预警家数" prop="redWarn" align="center" header-align="center" />
          <el-table-column label="黄色预警家数" prop="yellowWarn" align="center" header-align="center" />
          <el-table-column label="一票否决家数" prop="vetoCount" align="center" header-align="center" />
          <el-table-column label="已开整改单家数" prop="rectifyOpened" align="center" header-align="center" />
          <el-table-column label="待复核考核家数" prop="pendingReview" align="center" header-align="center" />
        </el-table>
      </div>

      <div class="dash-card">
        <div class="dash-card-title">四、周期均值趋势（季度）</div>
        <el-table class="inv-detail-main-table" :data="trendList" border stripe size="small" height="220">
          <el-table-column label="考核周期" prop="period" align="center" header-align="center" />
          <el-table-column label="供应商数" prop="supplierCount" align="center" header-align="center" />
          <el-table-column label="平均总分" prop="avgScore" align="center" header-align="center" />
          <el-table-column label="A级占比" prop="aRatio" align="center" header-align="center" />
          <el-table-column label="D级占比" prop="dRatio" align="center" header-align="center" />
        </el-table>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "StatsDashboard",
  data() {
    return {
      queryParams: { period: "2026Q4" },
      gradeDistList: [
        { grade: "A", supplierCount: 12, ratio: "33.3%", avgScore: 91.2 },
        { grade: "B", supplierCount: 14, ratio: "38.9%", avgScore: 78.6 },
        { grade: "C", supplierCount: 7, ratio: "19.4%", avgScore: 64.1 },
        { grade: "D", supplierCount: 3, ratio: "8.3%", avgScore: 45.8 }
      ],
      typeGradeList: [
        { supplierType: "高值耗材", aCount: 5, bCount: 4, cCount: 2, dCount: 1 },
        { supplierType: "低值耗材", aCount: 4, bCount: 6, cCount: 3, dCount: 1 },
        { supplierType: "试剂", aCount: 3, bCount: 4, cCount: 2, dCount: 1 }
      ],
      warnList: [
        { redWarn: 3, yellowWarn: 6, vetoCount: 1, rectifyOpened: 8, pendingReview: 4 }
      ],
      trendList: [
        { period: "2026Q1", supplierCount: 34, avgScore: 80.1, aRatio: "29.4%", dRatio: "8.8%" },
        { period: "2026Q2", supplierCount: 35, avgScore: 81.5, aRatio: "31.4%", dRatio: "8.6%" },
        { period: "2026Q3", supplierCount: 36, avgScore: 82.0, aRatio: "33.3%", dRatio: "8.3%" },
        { period: "2026Q4", supplierCount: 36, avgScore: 82.8, aRatio: "33.3%", dRatio: "8.3%" }
      ]
    };
  },
  methods: {
    noop() {
      this.$message.info("前端效果预览，暂未接逻辑");
    }
  }
};
</script>

<style>
.sa-dashboard .inv-detail-main-table .el-table__header-wrapper th,
.sa-dashboard .inv-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  height: 40px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}
.sa-dashboard .inv-detail-main-table .el-table__body td.el-table__cell {
  height: 40px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}
.sa-dashboard .inv-detail-main-table .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
</style>

<style scoped>
.app-container.first-inventory-page.sa-dashboard {
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.dash-toolbar {
  margin: 0 0 4px 0;
  flex: 0 0 auto;
}
.query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.sa-query-select {
  width: 160px;
}
.query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.query-actions .el-button {
  margin: 0 !important;
}
.dash-grid {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding-bottom: 6px;
}
.dash-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.04);
  padding: 10px 12px 12px;
  min-width: 0;
}
.dash-card-title {
  font-size: 14px;
  font-weight: 700;
  color: #334155;
  margin-bottom: 8px;
  line-height: 22px;
}
@media (max-width: 1200px) {
  .dash-grid {
    grid-template-columns: 1fr;
  }
}
</style>
