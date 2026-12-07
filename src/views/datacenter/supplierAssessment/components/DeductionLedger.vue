<template>
  <div class="app-container list-page first-inventory-page inv-detail-query sa-report-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-select v-model="queryParams.period" clearable placeholder="考核周期" class="sa-query-select">
              <el-option label="2026Q4" value="2026Q4" />
              <el-option label="2026Q3" value="2026Q3" />
            </el-select>
            <el-input
              v-model="queryParams.supplierName"
              clearable
              placeholder="供应商名称"
              class="sa-query-input"
              @keyup.enter.native="handleQuery"
            />
            <el-select v-model="queryParams.rectifyStatus" clearable placeholder="整改状态" class="sa-query-select">
              <el-option label="未开单" value="未开单" />
              <el-option label="整改中" value="整改中" />
              <el-option label="已闭环" value="已闭环" />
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
        <el-table-column label="考核周期" prop="period" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="供应商编码" prop="supplierCode" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="供应商名称" prop="supplierName" min-width="160" align="left" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="指标编码" prop="indicatorCode" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="指标名称" prop="indicatorName" min-width="130" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="单据类型" prop="billType" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="来源单据号" prop="sourceBillNo" min-width="140" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="发生日期" prop="occurDate" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="涉及金额(元)" prop="amount" min-width="120" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="扣分" prop="deductScore" min-width="80" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="问题描述" prop="problemDesc" min-width="180" align="left" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="责任科室" prop="dutyDept" min-width="110" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="整改单号" prop="rectifyNo" min-width="130" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="整改状态" prop="rectifyStatus" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
        <el-table-column label="审核状态" prop="auditStatus" min-width="100" align="center" header-align="center" show-overflow-tooltip resizable />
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
  { period: "2026Q4", supplierCode: "GYS001", supplierName: "京津医用耗材股份公司", indicatorCode: "JS-01", indicatorName: "准时交付", billType: "采购订单", sourceBillNo: "PO20261108012", occurDate: "2026-11-08", amount: "12800.00", deductScore: 1.5, problemDesc: "到货延迟2天", dutyDept: "设备科", rectifyNo: "ZG202612001", rectifyStatus: "整改中", auditStatus: "已审核" },
  { period: "2026Q4", supplierCode: "GYS003", supplierName: "石家庄检验试剂厂", indicatorCode: "ZL-02", indicatorName: "验收合格", billType: "验收单", sourceBillNo: "YS20261115008", occurDate: "2026-11-15", amount: "5600.00", deductScore: 2.0, problemDesc: "批次外观不合格退货", dutyDept: "检验科", rectifyNo: "ZG202612015", rectifyStatus: "整改中", auditStatus: "待审核" },
  { period: "2026Q4", supplierCode: "GYS008", supplierName: "华北高值植入物公司", indicatorCode: "FW-03", indicatorName: "服务响应", billType: "投诉单", sourceBillNo: "TS20261122003", occurDate: "2026-11-22", amount: "0.00", deductScore: 3.0, problemDesc: "紧急换货响应超时", dutyDept: "手术室", rectifyNo: "ZG202612028", rectifyStatus: "未开单", auditStatus: "待审核" },
  { period: "2026Q4", supplierCode: "GYS001", supplierName: "京津医用耗材股份公司", indicatorCode: "ZZ-01", indicatorName: "资质风险", billType: "资质台账", sourceBillNo: "ZZ20261001001", occurDate: "2026-10-01", amount: "0.00", deductScore: 1.0, problemDesc: "授权书临近过期未更新", dutyDept: "采购科", rectifyNo: "", rectifyStatus: "未开单", auditStatus: "已审核" }
];

export default {
  name: "DeductionLedger",
  components: { RightToolbar },
  data() {
    return {
      loading: false,
      showSearch: true,
      tableHeight: 400,
      total: MOCK_ROWS.length,
      tableList: MOCK_ROWS.slice(),
      queryParams: { pageNum: 1, pageSize: 10, period: "2026Q4", supplierName: "", rectifyStatus: null }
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
        if (this.queryParams.supplierName) {
          const key = String(this.queryParams.supplierName).trim();
          rows = rows.filter((r) => String(r.supplierName).indexOf(key) >= 0);
        }
        if (this.queryParams.rectifyStatus) rows = rows.filter((r) => r.rectifyStatus === this.queryParams.rectifyStatus);
        this.tableList = rows;
        this.total = rows.length;
        this.loading = false;
        this.$nextTick(() => this.updateTableHeight());
      }, 200);
    },
    resetQuery() {
      this.queryParams.period = "2026Q4";
      this.queryParams.supplierName = "";
      this.queryParams.rectifyStatus = null;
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
.sa-query-input {
  width: 180px;
  flex-shrink: 0;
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
