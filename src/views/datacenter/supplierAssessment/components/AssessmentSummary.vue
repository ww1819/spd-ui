<template>
  <div class="app-container list-page first-inventory-page inv-detail-query sa-report-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-select v-model="queryParams.period" clearable placeholder="考核周期" class="sa-query-select">
              <el-option label="2026Q4" value="2026Q4" />
              <el-option label="2026Q3" value="2026Q3" />
              <el-option label="2026Q2" value="2026Q2" />
            </el-select>
            <el-select v-model="queryParams.supplierType" clearable placeholder="供应商类型" class="sa-query-select">
              <el-option label="高值耗材" value="高值耗材" />
              <el-option label="低值耗材" value="低值耗材" />
              <el-option label="试剂" value="试剂" />
            </el-select>
            <el-select v-model="queryParams.grade" clearable placeholder="等级" class="sa-query-select sa-query-select--short">
              <el-option label="A" value="A" />
              <el-option label="B" value="B" />
              <el-option label="C" value="C" />
              <el-option label="D" value="D" />
            </el-select>
            <div class="ctk-query-actions query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="warning" size="small" icon="el-icon-download" class="spd-btn" @click="noop">导出</el-button>
        <el-button type="primary" size="small" icon="el-icon-printer" class="spd-btn" @click="noop">打印</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="handleQuery"></right-toolbar>
      </div>
    </el-row>

    <div class="table-container" ref="tablePanel">
      <el-table
        ref="reportTable"
        class="inv-detail-main-table"
        v-loading="loading"
        :data="tableList"
        :height="tableHeight"
        border
        stripe
      >
        <el-table-column type="selection" width="48" align="center" header-align="center" class-name="inv-select-col col-serial-center" />
        <el-table-column label="序号" width="52" align="center" header-align="center" class-name="inv-index-col col-serial-center">
          <template slot-scope="scope">
            <span class="col-serial-center-text">{{ scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="供应商" prop="supplierName" min-width="160" align="left" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="供应商类型" prop="supplierType" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="库房分类" prop="warehouseCategory" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="考核周期" prop="period" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="订单数" prop="orderCount" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="验收批次" prop="acceptBatchCount" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="准时交付率" prop="onTimeRate" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="验收合格率" prop="passRate" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="资质风险数" prop="qualifyRiskCount" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="投诉次数" prop="complaintCount" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="质量合规得分" prop="qualityScore" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="交付履约得分" prop="deliveryScore" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="价格合规得分" prop="priceScore" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="服务响应得分" prop="serviceScore" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="持续履约得分" prop="continueScore" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="人工调整分" prop="manualAdjust" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="否决标记" prop="vetoFlag" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="总分" prop="totalScore" min-width="80" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="等级" prop="grade" min-width="70" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="院内排名" prop="rankNo" min-width="90" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="预警状态" prop="warnStatus" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="整改单号" prop="rectifyNo" min-width="130" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="考核状态" prop="assessStatus" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-container">
        <el-pagination
          background
          :current-page="queryParams.pageNum"
          :page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import RightToolbar from "@/components/RightToolbar";

const MOCK_ROWS = [
  { supplierName: "河北医疗器械有限公司", supplierType: "高值耗材", warehouseCategory: "骨科材料", period: "2026Q4", orderCount: 86, acceptBatchCount: 42, onTimeRate: "96.5%", passRate: "99.1%", qualifyRiskCount: 0, complaintCount: 1, qualityScore: 28.5, deliveryScore: 24.0, priceScore: 18.0, serviceScore: 12.5, continueScore: 8.0, manualAdjust: 0, vetoFlag: "否", totalScore: 91.0, grade: "A", rankNo: 1, warnStatus: "正常", rectifyNo: "", assessStatus: "已发布" },
  { supplierName: "京津医用耗材股份公司", supplierType: "低值耗材", warehouseCategory: "护理耗材", period: "2026Q4", orderCount: 120, acceptBatchCount: 65, onTimeRate: "91.2%", passRate: "97.8%", qualifyRiskCount: 1, complaintCount: 2, qualityScore: 25.0, deliveryScore: 21.5, priceScore: 16.0, serviceScore: 11.0, continueScore: 7.0, manualAdjust: -1, vetoFlag: "否", totalScore: 79.5, grade: "B", rankNo: 8, warnStatus: "黄色预警", rectifyNo: "ZG202612001", assessStatus: "待复核" },
  { supplierName: "石家庄检验试剂厂", supplierType: "试剂", warehouseCategory: "检验试剂", period: "2026Q4", orderCount: 54, acceptBatchCount: 30, onTimeRate: "88.0%", passRate: "95.0%", qualifyRiskCount: 2, complaintCount: 3, qualityScore: 20.0, deliveryScore: 18.0, priceScore: 14.0, serviceScore: 9.0, continueScore: 5.0, manualAdjust: -3, vetoFlag: "否", totalScore: 63.0, grade: "C", rankNo: 21, warnStatus: "红色预警", rectifyNo: "ZG202612015", assessStatus: "整改中" },
  { supplierName: "华北高值植入物公司", supplierType: "高值耗材", warehouseCategory: "介入材料", period: "2026Q4", orderCount: 33, acceptBatchCount: 18, onTimeRate: "82.0%", passRate: "90.0%", qualifyRiskCount: 3, complaintCount: 5, qualityScore: 15.0, deliveryScore: 12.0, priceScore: 10.0, serviceScore: 6.0, continueScore: 3.0, manualAdjust: -5, vetoFlag: "是", totalScore: 41.0, grade: "D", rankNo: 36, warnStatus: "一票否决", rectifyNo: "ZG202612028", assessStatus: "已否决" }
];

export default {
  name: "AssessmentSummary",
  components: { RightToolbar },
  data() {
    return {
      loading: false,
      showSearch: true,
      tableHeight: 400,
      total: MOCK_ROWS.length,
      tableList: MOCK_ROWS.slice(),
      queryParams: { pageNum: 1, pageSize: 10, period: "2026Q4", supplierType: null, grade: null }
    };
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
    });
    window.addEventListener("resize", this.updateTableHeight);
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.updateTableHeight);
  },
  methods: {
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.reportTable && this.$refs.reportTable.doLayout) this.$refs.reportTable.doLayout();
          });
        }
      });
    },
    handleQuery() {
      this.loading = true;
      setTimeout(() => {
        let rows = MOCK_ROWS.slice();
        if (this.queryParams.period) rows = rows.filter((r) => r.period === this.queryParams.period);
        if (this.queryParams.supplierType) rows = rows.filter((r) => r.supplierType === this.queryParams.supplierType);
        if (this.queryParams.grade) rows = rows.filter((r) => r.grade === this.queryParams.grade);
        this.tableList = rows;
        this.total = rows.length;
        this.loading = false;
        this.$nextTick(() => this.updateTableHeight());
      }, 200);
    },
    resetQuery() {
      this.queryParams.period = "2026Q4";
      this.queryParams.supplierType = null;
      this.queryParams.grade = null;
      this.queryParams.pageNum = 1;
      this.handleQuery();
    },
    handleSizeChange(val) {
      this.queryParams.pageSize = val;
      this.queryParams.pageNum = 1;
    },
    handleCurrentChange(val) {
      this.queryParams.pageNum = val;
    },
    noop() {
      this.$message.info("前端效果预览，暂未接逻辑");
    }
  }
};
</script>

<style>
/* 对齐库存明细表头/行高 */
.sa-report-page .inv-detail-main-table .el-table__header-wrapper th,
.sa-report-page .inv-detail-main-table .el-table__header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.sa-report-page .inv-detail-main-table .el-table__header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.sa-report-page .inv-detail-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.sa-report-page .inv-detail-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.sa-report-page .inv-detail-main-table .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
.sa-report-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.sa-report-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.sa-report-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
.sa-report-page .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex: 0 0 auto !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
}
.sa-report-page .pagination-wrapper .pagination-container {
  margin-left: auto !important;
  padding: 0 4px !important;
}
</style>

<style scoped>
.app-container.first-inventory-page {
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.form-fields-container {
  margin: 0 0 4px 0;
  flex: 0 0 auto;
}
.query-row-first {
  margin-bottom: 0;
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
  flex-shrink: 0;
}
.sa-query-select--short {
  width: 110px;
}
.query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  height: 32px;
}
.query-actions .el-button {
  margin: 0 !important;
}
.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}
.table-container {
  margin: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
  flex: 1 1 auto;
}
.col-serial-center-text {
  display: inline-block;
  width: 100%;
  text-align: center;
}
</style>
